import { NextRequest, NextResponse } from "next/server";
import { initDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, organization = "", group_id, email = "", notes = "" } = body;

    // Validation
    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter your full name." },
        { status: 400 }
      );
    }

    if (!group_id || typeof group_id !== "string") {
      return NextResponse.json(
        { success: false, error: "Please select a working group." },
        { status: 400 }
      );
    }

    const trimmedName = name.trim();
    const trimmedOrg = String(organization || "").trim();
    const trimmedEmail = String(email || "").trim().toLowerCase();
    const trimmedNotes = String(notes || "").trim();

    const db = await initDb();

    // Verify group exists
    const groupCheck = await db.execute({
      sql: "SELECT id, name, room, max_participants FROM groups WHERE id = ?",
      args: [group_id],
    });

    if (groupCheck.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: "The selected working group does not exist." },
        { status: 404 }
      );
    }

    const groupRow = groupCheck.rows[0];
    const groupName = String(groupRow.name);
    const room = String(groupRow.room || "");
    const maxParticipants = Number(groupRow.max_participants);

    const participantId = `p-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    // ATOMIC CONDITIONAL INSERT:
    // Guarantees that even with concurrent requests, network lag, or stale page state,
    // the row is inserted IF AND ONLY IF:
    // 1. Current group participant count is strictly less than max_participants
    // 2. No participant with the same name already exists (case-insensitive)
    const insertResult = await db.execute({
      sql: `
        INSERT INTO participants (id, name, email, organization, notes, group_id, created_at)
        SELECT 
          CAST(? AS TEXT), 
          CAST(? AS TEXT), 
          CAST(? AS TEXT), 
          CAST(? AS TEXT), 
          CAST(? AS TEXT), 
          CAST(? AS TEXT), 
          CAST(? AS TIMESTAMP)
        WHERE (
          SELECT COUNT(*) FROM participants WHERE group_id = ?
        ) < (
          SELECT max_participants FROM groups WHERE id = ?
        )
        AND NOT EXISTS (
          SELECT 1 FROM participants WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
        );
      `,
      args: [
        participantId,
        trimmedName,
        trimmedEmail,
        trimmedOrg,
        trimmedNotes,
        group_id,
        now,
        group_id,
        group_id,
        trimmedName,
      ],
    });

    // If rowsAffected is 0, the atomic condition prevented the insert
    if (insertResult.rowsAffected === 0) {
      // Check whether it was rejected due to duplicate name or full group
      const duplicateCheck = await db.execute({
        sql: `
          SELECT p.name, g.name as group_name 
          FROM participants p 
          JOIN groups g ON p.group_id = g.id 
          WHERE LOWER(TRIM(p.name)) = LOWER(TRIM(?))
        `,
        args: [trimmedName],
      });

      if (duplicateCheck.rows.length > 0) {
        const assignedGroup = String(duplicateCheck.rows[0].group_name);
        return NextResponse.json(
          {
            success: false,
            error: `A participant with the name "${trimmedName}" is already registered for "${assignedGroup}".`,
          },
          { status: 409 }
        );
      }

      // Otherwise, the group reached maximum capacity in real time
      return NextResponse.json(
        {
          success: false,
          error: `"${groupName}" has reached full capacity (${maxParticipants}/${maxParticipants} spots taken). Please select another group.`,
        },
        { status: 409 }
      );
    }

    // Successfully inserted atomically
    return NextResponse.json({
      success: true,
      message: "Registration completed successfully!",
      registration: {
        id: participantId,
        name: trimmedName,
        organization: trimmedOrg,
        group_id,
        group_name: groupName,
        room,
        registered_at: now,
      },
    });
  } catch (error) {
    console.error("Error registering participant:", error);
    return NextResponse.json(
      { success: false, error: "An error occurred during registration. Please try again." },
      { status: 500 }
    );
  }
}
