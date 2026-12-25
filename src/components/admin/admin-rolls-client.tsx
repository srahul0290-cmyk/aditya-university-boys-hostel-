"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import type { ApprovedRollNumber, HostelBlock } from "@/types/database";

export function AdminRollsClient({
  initialRolls,
  blocks,
}: {
  initialRolls: ApprovedRollNumber[];
  blocks: HostelBlock[];
}) {
  const router = useRouter();
  const [rolls, setRolls] = React.useState(initialRolls);
  const [rollNumber, setRollNumber] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [department, setDepartment] = React.useState("CSE");
  const [year, setYear] = React.useState("1");
  const [blockId, setBlockId] = React.useState(blocks[0]?.id ?? "");
  const [adding, setAdding] = React.useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await fetch("/api/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "roll_number",
          roll_number: rollNumber,
          full_name: fullName,
          department,
          year_of_study: Number(year),
          assigned_block_id: blockId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not add roll number.");
        return;
      }
      setRolls((prev) => [data.item, ...prev]);
      setRollNumber("");
      setFullName("");
      toast.success(`Pre-approved ${data.item.roll_number}.`);
      router.refresh();
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "roll_number_delete", id }),
    });
    if (res.ok) {
      setRolls((prev) => prev.filter((r) => r.id !== id));
      toast.success("Removed unclaimed roll number.");
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Pre-Approve New Student Roll Number</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="rn">Roll Number *</Label>
              <Input
                id="rn"
                placeholder="24A91A0511"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                className="uppercase font-mono"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fn">Student Full Name *</Label>
              <Input
                id="fn"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dept">Department</Label>
              <Input
                id="dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="yr">Year</Label>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger id="yr">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Year 1</SelectItem>
                  <SelectItem value="2">Year 2</SelectItem>
                  <SelectItem value="3">Year 3</SelectItem>
                  <SelectItem value="4">Year 4</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="blk">Block</Label>
              <Select value={blockId} onValueChange={setBlockId}>
                <SelectTrigger id="blk">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {blocks.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" variant="accent" disabled={adding}>
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Approve
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Roll Number</TableHead>
              <TableHead>Student Name</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Block</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rolls.map((r) => {
              const blk = blocks.find((b) => b.id === r.assigned_block_id);
              return (
                <TableRow key={r.id}>
                  <TableCell className="font-mono font-bold text-xs">{r.roll_number}</TableCell>
                  <TableCell className="font-medium text-sm">{r.full_name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.department} · Year {r.year_of_study}
                  </TableCell>
                  <TableCell className="text-xs">{blk?.code ?? "—"}</TableCell>
                  <TableCell>
                    {r.is_claimed ? (
                      <Badge variant="success">Registered</Badge>
                    ) : (
                      <Badge variant="outline">Available</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {!r.is_claimed ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(r.id)}
                        className="text-red-600 hover:text-red-700"
                        aria-label={`Remove ${r.roll_number}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
