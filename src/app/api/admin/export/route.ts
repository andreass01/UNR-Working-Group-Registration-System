import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { initDb } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await connection();
  try {
    const auth = await isAuthenticated();
    if (!auth) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const groupId = searchParams.get("groupId");

    const db = await initDb();

    let query = `
      SELECT 
        p.id,
        p.name,
        p.email,
        p.organization,
        p.notes,
        p.created_at,
        g.name as group_name,
        g.room as group_room
      FROM participants p
      JOIN groups g ON p.group_id = g.id
    `;

    const args: string[] = [];
    if (groupId && groupId !== "all") {
      query += ` WHERE p.group_id = ?`;
      args.push(groupId);
    }

    query += " ORDER BY g.name ASC, p.name ASC";

    const result = await db.execute({ sql: query, args });

    // Build CSV with UTF-8 BOM so Excel opens it with proper characters
    const header = ["Full Name", "Organization", "Working Group", "Room", "Registered At"];
    const rows = result.rows.map((r) => [
      escapeCsv(String(r.name || "")),
      escapeCsv(String(r.organization || "")),
      escapeCsv(String(r.group_name || "")),
      escapeCsv(String(r.group_room || "")),
      escapeCsv(new Date(String(r.created_at)).toISOString()),
    ]);

    const csvContent = "\uFEFF" + [header.join(","), ...rows.map((r) => r.join(","))].join("\r\n");

    const filename = groupId && groupId !== "all" 
      ? `UNR_Group_${groupId}_Participants.csv` 
      : "UNR_Working_Groups_All_Participants.csv";

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Export error:", error);
    return new NextResponse("Export error", { status: 500 });
  }
}

function escapeCsv(text: string): string {
  if (text.includes(",") || text.includes('"') || text.includes("\n") || text.includes("\r")) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}
