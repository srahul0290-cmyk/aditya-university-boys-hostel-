"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { HostelBlock, Room } from "@/types/database";

export function AdminBlocksClient({
  initialBlocks,
  initialRooms,
}: {
  initialBlocks: HostelBlock[];
  initialRooms: Room[];
}) {
  const router = useRouter();
  const [blocks, setBlocks] = React.useState(initialBlocks);
  const [rooms, setRooms] = React.useState(initialRooms);

  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [gender, setGender] = React.useState<"boys" | "girls" | "co-ed">("boys");
  const [floors, setFloors] = React.useState("4");
  const [wName, setWName] = React.useState("");
  const [wPhone, setWPhone] = React.useState("");
  const [wEmail, setWEmail] = React.useState("");
  const [addingBlock, setAddingBlock] = React.useState(false);

  const [roomBlockId, setRoomBlockId] = React.useState(blocks[0]?.id ?? "");
  const [roomNo, setRoomNo] = React.useState("");
  const [roomFloor, setRoomFloor] = React.useState("1");
  const [addingRoom, setAddingRoom] = React.useState(false);

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    setAddingBlock(true);
    try {
      const res = await fetch("/api/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "block",
          code,
          name,
          gender,
          total_floors: Number(floors),
          warden_contact_name: wName,
          warden_contact_phone: wPhone,
          warden_contact_email: wEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not create block.");
        return;
      }
      setBlocks((prev) => [...prev, data.item]);
      setCode("");
      setName("");
      setWName("");
      setWPhone("");
      setWEmail("");
      toast.success(`Added block ${data.item.code}.`);
      router.refresh();
    } finally {
      setAddingBlock(false);
    }
  }

  async function handleAddRoom(e: React.FormEvent) {
    e.preventDefault();
    setAddingRoom(true);
    try {
      const res = await fetch("/api/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "room",
          block_id: roomBlockId,
          room_number: roomNo,
          floor: Number(roomFloor),
          capacity: 4,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not add room.");
        return;
      }
      setRooms((prev) => [...prev, data.item]);
      setRoomNo("");
      toast.success(`Added room ${data.item.room_number}.`);
      router.refresh();
    } finally {
      setAddingRoom(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {blocks.map((b) => {
          const blkRooms = rooms.filter((r) => r.block_id === b.id);
          return (
            <Card key={b.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-orange-accent" aria-hidden="true" />
                    <CardTitle className="text-base">{b.code}</CardTitle>
                  </div>
                  <Badge variant="outline" className="capitalize">
                    {b.gender}
                  </Badge>
                </div>
                <CardDescription>{b.name}</CardDescription>
              </CardHeader>
              <CardContent className="text-xs space-y-1.5 text-muted-foreground">
                <p>
                  <strong className="text-foreground">{blkRooms.length}</strong> rooms ·{" "}
                  {b.total_floors} floors
                </p>
                <p>Warden: {b.warden_contact_name}</p>
                <p>Phone: {b.warden_contact_phone}</p>
                <p className="truncate">Email: {b.warden_contact_email}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Add Hostel Block</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddBlock} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="bcode">Code *</Label>
                  <Input id="bcode" placeholder="GH-B" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="bgender">Type *</Label>
                  <Select value={gender} onValueChange={(v) => setGender(v as "boys" | "girls" | "co-ed")}>
                    <SelectTrigger id="bgender"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="boys">Boys</SelectItem>
                      <SelectItem value="girls">Girls</SelectItem>
                      <SelectItem value="co-ed">Co-Ed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="bname">Block Name *</Label>
                  <Input id="bname" placeholder="Girls Hostel Block B" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="bfloors">Floors</Label>
                  <Input id="bfloors" type="number" min={1} max={30} value={floors} onChange={(e) => setFloors(e.target.value)} required />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="bwname">Warden Name *</Label>
                <Input id="bwname" placeholder="Warden contact name" value={wName} onChange={(e) => setWName(e.target.value)} required />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="bwphone">Warden Phone *</Label>
                  <Input id="bwphone" placeholder="+91 90000 00105" value={wPhone} onChange={(e) => setWPhone(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="bwemail">Warden Email *</Label>
                  <Input id="bwemail" type="email" placeholder="warden@adityauniversity.edu.in" value={wEmail} onChange={(e) => setWEmail(e.target.value)} required />
                </div>
              </div>
              <Button type="submit" variant="accent" disabled={addingBlock}>
                {addingBlock ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Hostel Block
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Add Room to Block</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddRoom} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="rblock">Hostel Block *</Label>
                <Select value={roomBlockId} onValueChange={setRoomBlockId}>
                  <SelectTrigger id="rblock"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {blocks.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.code} — {b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="rnum">Room Number *</Label>
                  <Input id="rnum" placeholder="e.g. 405" value={roomNo} onChange={(e) => setRoomNo(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="rfloor">Floor</Label>
                  <Input id="rfloor" type="number" min={0} max={30} value={roomFloor} onChange={(e) => setRoomFloor(e.target.value)} required />
                </div>
              </div>
              <Button type="submit" disabled={addingRoom}>
                {addingRoom ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Room
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
