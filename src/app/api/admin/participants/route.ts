import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { initDb } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await connection();
  try {
    const auth = await isAuthenticated();
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const groupId = searchParams.get("groupId");
    const search = searchParams.get("search");

    const db = await initDb();

    let query = `
      SELECT 
        p.id,
        p.name,
        p.email,
        p.organization,
        p.notes,
        p.group_id,
        p.created_at,
        g.name as group_name,
        g.room as group_room,
        g.max_participants
      FROM participants p
      JOIN groups g ON p.group_id = g.id
    `;

    const conditions: string[] = [];
    const args: (string | number)[] = [];

    if (groupId && groupId !== "all") {
      conditions.push("p.group_id = ?");
      args.push(groupId);
    }

    if (search && search.trim().length > 0) {
      conditions.push("(LOWER(p.name) LIKE ? OR LOWER(p.organization) LIKE ?)");
      const term = `%${search.trim().toLowerCase()}%`;
      args.push(term, term);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += " ORDER BY p.created_at DESC";

    const result = await db.execute({
      sql: query,
      args,
    });

    const participants = result.rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      email: String(row.email),
      organization: String(row.organization || ""),
      notes: String(row.notes || ""),
      group_id: String(row.group_id),
      group_name: String(row.group_name),
      group_room: String(row.group_room || ""),
      created_at: String(row.created_at),
    }));

    return NextResponse.json({ success: true, participants });
  } catch (error) {
    console.error("Error fetching participants:", error);
    return NextResponse.json(
      { success: false, error: "Could not retrieve participants." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await isAuthenticated();
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Participant ID is required." },
        { status: 400 }
      );
    }

    const db = await initDb();
    await db.execute({
      sql: "DELETE FROM participants WHERE id = ?",
      args: [id],
    });

    return NextResponse.json({ success: true, message: "Participant removed." });
  } catch (error) {
    console.error("Error deleting participant:", error);
    return NextResponse.json(
      { success: false, error: "Failed to remove participant." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await isAuthenticated();
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { id, group_id } = body;

    if (!id || !group_id) {
      return NextResponse.json(
        { success: false, error: "Participant ID and target group ID are required." },
        { status: 400 }
      );
    }

    const db = await initDb();

    // Check if target group has available capacity
    const groupCheck = await db.execute({
      sql: `
        SELECT g.max_participants, COUNT(p.id) as current_count
        FROM groups g
        LEFT JOIN participants p ON g.id = p.group_id
        WHERE g.id = ?
        GROUP BY g.id, g.max_participants
      `,
      args: [group_id],
    });

    if (groupCheck.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: "Target working group not found." },
        { status: 404 }
      );
    }

    const max = Number(groupCheck.rows[0].max_participants);
    const current = Number(groupCheck.rows[0].current_count);

    if (current >= max) {
      return NextResponse.json(
        { success: false, error: "The target group has already reached its maximum capacity." },
        { status: 409 }
      );
    }

    await db.execute({
      sql: "UPDATE participants SET group_id = ? WHERE id = ?",
      args: [group_id, id],
    });

    return NextResponse.json({ success: true, message: "Participant reassigned to new group." });
  } catch (error) {
    console.error("Error moving participant:", error);
    return NextResponse.json(
      { success: false, error: "Failed to reassign participant." },
      { status: 500 }
    );
  }
}
