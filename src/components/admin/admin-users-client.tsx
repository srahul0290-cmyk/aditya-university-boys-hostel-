"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { HostelBlock, Profile, UserRole } from "@/types/database";

export function AdminUsersClient({
  users,
  blocks,
}: {
  users: Profile[];
  blocks: HostelBlock[];
}) {
  const router = useRouter();
  const [rows, setRows] = React.useState(users);
  const [savingId, setSavingId] = React.useState<string | null>(null);

  function patchRow(id: string, patch: Partial<Profile>) {
    setRows((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }

  async function saveUser(user: Profile) {
    setSavingId(user.id);
    try {
      const res = await fetch("/api/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "user_update",
          user_id: user.id,
          role: user.role,
          block_id: user.block_id || null,
          staff_specialty: user.staff_specialty || null,
          is_active: user.is_active,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update user.");
        return;
      }
      toast.success(`Updated ${user.full_name}.`);
      router.refresh();
    } finally {
      setSavingId(null);
    }
  }

  return (
    <Card className="overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Assigned Block</TableHead>
            <TableHead>Staff Specialty</TableHead>
            <TableHead>Active</TableHead>
            <TableHead className="text-right">Save</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((u) => (
            <TableRow key={u.id}>
              <TableCell>
                <p className="font-semibold text-sm">{u.full_name}</p>
                <p className="text-xs text-muted-foreground">{u.email}</p>
                {u.roll_number ? (
                  <Badge variant="outline" className="mt-1 font-mono text-[10px]">
                    {u.roll_number}
                  </Badge>
                ) : null}
              </TableCell>
              <TableCell>
                <Select
                  value={u.role}
                  onValueChange={(v) => patchRow(u.id, { role: v as UserRole })}
                >
                  <SelectTrigger className="w-32 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student">Student</SelectItem>
                    <SelectItem value="warden">Warden</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell>
                <Select
                  value={u.block_id || "none"}
                  onValueChange={(v) =>
                    patchRow(u.id, { block_id: v === "none" ? null : v })
                  }
                >
                  <SelectTrigger className="w-32 h-9">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {blocks.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell>
                <Input
                  className="w-40 h-9 text-xs"
                  placeholder="e.g. Electrical"
                  value={u.staff_specialty ?? ""}
                  onChange={(e) =>
                    patchRow(u.id, { staff_specialty: e.target.value })
                  }
                />
              </TableCell>
              <TableCell>
                <Switch
                  checked={u.is_active}
                  onCheckedChange={(v) => patchRow(u.id, { is_active: v })}
                  aria-label={`Active status for ${u.full_name}`}
                />
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="sm"
                  onClick={() => saveUser(u)}
                  disabled={savingId === u.id}
                >
                  {savingId === u.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
