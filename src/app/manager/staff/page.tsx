'use client';

import React, { useEffect, useState } from 'react';
import { Users, Search, Building2, MapPin, Mail, Phone } from 'lucide-react';
import { UserProfile } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export default function ManagerStaffPage() {
  const [staffList, setStaffList] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // API automatically scopes users to the manager's assigned department/centers
    fetch('/api/staff')
      .then((res) => res.json())
      .then((data) => {
        if (data.users) setStaffList(data.users);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filteredStaff = staffList.filter((s) => {
    return (
      s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2 tracking-tight">
          <Users className="h-5 w-5 text-primary shrink-0" /> Assigned Department Staff
        </h1>
        <p className="text-xs text-muted-foreground font-medium mt-0.5">
          View active field Staffs and officers assigned to your department and procurement centers.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              placeholder="Search staff by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <Badge variant="outline" className="text-xs font-bold tabular-nums">
            {filteredStaff.length} Members in Department
          </Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-bold text-foreground">Department Roster</CardTitle>
          <CardDescription>Field officers expected to log daily activity reports</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="p-8 text-center text-xs text-muted-foreground">Loading department staff...</div>
          ) : filteredStaff.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">No Staffs found matching criteria.</div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table className="tabular-nums">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Designation</TableHead>
                      <TableHead>Center / Hub</TableHead>
                      <TableHead>Contact Phone</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStaff.map((staff) => (
                      <TableRow key={staff.uid}>
                        <TableCell>
                          <div>
                            <p className="font-bold text-foreground">{staff.fullName}</p>
                            <p className="text-[11px] text-muted-foreground font-medium font-mono">{staff.employeeId} • {staff.email}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs font-medium text-muted-foreground">{staff.designation || 'Field Staff'}</TableCell>
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {staff.assignedCenterNames?.[0] || 'Nashik Center'}
                        </TableCell>
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {staff.phone || '—'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={staff.accountStatus === 'active' ? 'default' : 'secondary'}>
                            {staff.accountStatus.toUpperCase()}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Staff Cards (< 768px) */}
              <div className="md:hidden space-y-3 tabular-nums">
                {filteredStaff.map((staff) => (
                  <div key={staff.uid} className="rounded-xl border border-border bg-card p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-foreground truncate">{staff.fullName}</p>
                        <p className="text-[11px] text-muted-foreground font-mono truncate">{staff.employeeId} • {staff.email}</p>
                      </div>
                      <Badge variant={staff.accountStatus === 'active' ? 'default' : 'secondary'} className="text-[10px] shrink-0">
                        {staff.accountStatus.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                      <div><span className="block text-[10px] uppercase">Designation</span><span className="font-semibold text-foreground">{staff.designation || 'Field Staff'}</span></div>
                      <div><span className="block text-[10px] uppercase">Center</span><span className="font-semibold text-foreground">{staff.assignedCenterNames?.[0] || 'Nashik Center'}</span></div>
                    </div>
                    {staff.phone && (
                      <p className="text-[11px] text-muted-foreground">Phone: <span className="font-semibold text-foreground">{staff.phone}</span></p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
