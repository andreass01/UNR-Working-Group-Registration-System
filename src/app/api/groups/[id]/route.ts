import { NextRequest, NextResponse } from "next/server";
import { initDb } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await isAuthenticated();
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { name, description, room, max_participants } = body;

    const db = await initDb();

    // Check if group exists
    const check = await db.execute({
      sql: "SELECT id FROM groups WHERE id = ?",
      args: [id],
    });

    if (check.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: "Working group not found." },
        { status: 404 }
      );
    }

    const updates: string[] = [];
    const args: (string | number)[] = [];

    if (typeof name === "string" && name.trim().length > 0) {
      updates.push("name = ?");
      args.push(name.trim());
    }
    if (typeof description === "string") {
      updates.push("description = ?");
      args.push(description.trim());
    }
    if (typeof room === "string") {
      updates.push("room = ?");
      args.push(room.trim());
    }
    if (max_participants !== undefined) {
      const maxCount = parseInt(String(max_participants), 10);
      if (!isNaN(maxCount) && maxCount >= 1) {
        updates.push("max_participants = ?");
        args.push(maxCount);
      }
    }

    if (updates.length > 0) {
      args.push(id);
      await db.execute({
        sql: `UPDATE groups SET ${updates.join(", ")} WHERE id = ?`,
        args,
      });
    }

    return NextResponse.json({ success: true, message: "Working group updated successfully." });
  } catch (error) {
    console.error("Error updating group:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update working group." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await isAuthenticated();
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const db = await initDb();

    // Delete participants in this group first (cascade)
    await db.execute({
      sql: "DELETE FROM participants WHERE group_id = ?",
      args: [id],
    });

    // Delete group
    await db.execute({
      sql: "DELETE FROM groups WHERE id = ?",
      args: [id],
    });

    return NextResponse.json({ success: true, message: "Working group deleted." });
  } catch (error) {
    console.error("Error deleting group:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete working group." },
      { status: 500 }
    );
  }
}
