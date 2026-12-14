import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { initDb } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function GET() {
  await connection();
  try {
    const db = await initDb();
    
    // Fetch all groups with their current participant counts
    const result = await db.execute(`
      SELECT 
        g.id,
        g.name,
        g.description,
        g.room,
        g.max_participants,
        g.created_at,
        COUNT(p.id) as registered_count
      FROM groups g
      LEFT JOIN participants p ON g.id = p.group_id
      GROUP BY g.id, g.name, g.description, g.room, g.max_participants, g.created_at
      ORDER BY g.created_at ASC
    `);

    const groups = result.rows.map((row) => {
      const maxParticipants = Number(row.max_participants);
      const registeredCount = Number(row.registered_count);
      const isFull = registeredCount >= maxParticipants;
      const remainingSlots = Math.max(0, maxParticipants - registeredCount);

      return {
        id: String(row.id),
        name: String(row.name),
        description: String(row.description || ""),
        room: String(row.room || ""),
        max_participants: maxParticipants,
        registered_count: registeredCount,
        remaining_slots: remainingSlots,
        is_full: isFull,
        created_at: String(row.created_at),
      };
    });

    return NextResponse.json({ success: true, groups });
  } catch (error) {
    console.error("Error fetching groups:", error);
    return NextResponse.json(
      { success: false, error: "Could not retrieve working groups." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await isAuthenticated();
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Please log in as administrator." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { name, description = "", room = "", max_participants = 20 } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "Group name is required." },
        { status: 400 }
      );
    }

    const maxCount = parseInt(String(max_participants), 10);
    if (isNaN(maxCount) || maxCount < 1) {
      return NextResponse.json(
        { success: false, error: "Maximum participant count must be at least 1." },
        { status: 400 }
      );
    }

    const db = await initDb();
    const newId = `group-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    await db.execute({
      sql: `INSERT INTO groups (id, name, description, room, max_participants) VALUES (?, ?, ?, ?, ?)`,
      args: [newId, name.trim(), description.trim(), room.trim(), maxCount],
    });

    return NextResponse.json({
      success: true,
      message: "Working group created successfully!",
      group: {
        id: newId,
        name: name.trim(),
        description: description.trim(),
        room: room.trim(),
        max_participants: maxCount,
        registered_count: 0,
        remaining_slots: maxCount,
        is_full: false,
      },
    });
  } catch (error) {
    console.error("Error creating group:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create working group." },
      { status: 500 }
    );
  }
}
