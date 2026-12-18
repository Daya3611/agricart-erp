'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Users,
  Edit,
  Trash2,
  Search,
  CheckCircle,
  AlertTriangle,
  Power,
  RefreshCw,
} from 'lucide-react';
import { Department } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Modal State
  const [openModal, setOpenModal] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete State
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deptToDelete, setDeptToDelete] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Feedback Notification
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/departments?all=true');
      const data = await res.json();
      if (data.departments) setDepartments(data.departments);
    } catch (err: any) {
      console.error('Failed to load departments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const openCreateModal = () => {
    setEditingDept(null);
    setName('');
    setCode('');
    setDescription('');
    setActive(true);
    setFormError(null);
    setOpenModal(true);
  };

  const openEditModal = (dept: Department) => {
    setEditingDept(dept);
    setName(dept.name);
    setCode(dept.code);
    setDescription(dept.description || '');
    setActive(dept.active ?? true);
    setFormError(null);
    setOpenModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      setFormError('Department name and code are required.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const endpoint = editingDept ? `/api/departments/${editingDept.id}` : '/api/departments';
      const method = editingDept ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim(),
          active,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save department.');
      }

      showNotification('success', editingDept ? `Department "${name}" updated successfully.` : `Department "${name}" created successfully.`);
      setOpenModal(false);
      fetchDepartments();
    } catch (err: any) {
      setFormError(err.message || 'Error occurred while saving department.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (dept: Department) => {
    try {
      const res = await fetch(`/api/departments/${dept.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !dept.active }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showNotification('success', `Department "${dept.name}" marked as ${!dept.active ? 'Active' : 'Inactive'}.`);
        fetchDepartments();
      } else {
        showNotification('error', data.error || 'Failed to update department status.');
      }
    } catch (err: any) {
      showNotification('error', err.message || 'Error updating status.');
    }
  };

  const handleDelete = async () => {
    if (!deptToDelete) return;
    setDeleting(true);

    try {
      const res = await fetch(`/api/departments/${deptToDelete.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete department.');
      }

      showNotification('success', `Department "${deptToDelete.name}" removed successfully.`);
      setDeleteConfirmOpen(false);
      setDeptToDelete(null);
      fetchDepartments();
    } catch (err: any) {
      showNotification('error', err.message || 'Error occurred while deleting department.');
      setDeleteConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const filteredDepartments = departments.filter((dept) => {
    const matchesSearch =
      dept.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dept.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (dept.description || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && dept.active) ||
      (statusFilter === 'inactive' && !dept.active);

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary shrink-0" /> Departments
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage organizational divisions across Field Operations, Quality Assurance, Supply Chain, and Extension Services.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={() => fetchDepartments()}
            variant="outline"
            size="sm"
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
          <Button onClick={openCreateModal} size="sm">
            <Plus className="h-4 w-4" /> Add Department
          </Button>
        </div>
      </div>

      {notification && (
        <div
          className={`p-3.5 rounded-lg text-xs font-semibold border ${notification.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-200'
            : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200'
            }`}
        >
          {notification.message}
        </div>
      )}

      {/* Filter and Search Bar */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by name, code, or description"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-muted-foreground">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              aria-label="Filter departments by status"
              className="h-9 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">All ({departments.length})</option>
              <option value="active">Active Only ({departments.filter((d) => d.active).length})</option>
              <option value="inactive">Inactive Only ({departments.filter((d) => !d.active).length})</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Department Cards Grid */}
      {loading ? (
        <div className="p-8 text-center text-xs text-muted-foreground">Loading departments...</div>
      ) : filteredDepartments.length === 0 ? (
        <div className="p-8 text-center text-xs text-muted-foreground bg-muted/40 rounded-xl border border-border">
          No departments found matching your search. Click &quot;Add Department&quot; to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredDepartments.map((dept) => (
            <Card
              key={dept.id}
              className={`hover:border-primary/40 transition-colors ${!dept.active ? 'bg-muted/40 opacity-80' : ''}`}
            >
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div className="space-y-1 min-w-0">
                  <CardTitle className="text-base font-bold text-foreground truncate">
                    {dept.name}
                  </CardTitle>
                  <CardDescription className="text-xs text-primary font-semibold font-mono">
                    {dept.code}
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={dept.active ? 'default' : 'secondary'} className="text-[10px]">
                    {dept.active ? 'ACTIVE' : 'INACTIVE'}
                  </Badge>

                  {/* Actions Toolbar */}
                  <div className="flex items-center gap-1 border-l border-border pl-2">
                    <Button
                      size="sm"
                      variant="outline"
                      title="Edit Department"
                      onClick={() => openEditModal(dept)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-primary"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      title={dept.active ? 'Deactivate Department' : 'Activate Department'}
                      onClick={() => handleToggleActive(dept)}
                      className={`h-8 w-8 p-0 ${dept.active
                        ? 'text-muted-foreground hover:text-amber-600'
                        : 'text-primary'
                        }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                    </Button>

                    {/* Delete / Remove Button */}
                    <Button
                      size="sm"
                      variant="outline"
                      title="Delete / Remove Department"
                      onClick={() => {
                        setDeptToDelete(dept);
                        setDeleteConfirmOpen(true);
                      }}
                      className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 pt-1">
                <p className="text-xs text-muted-foreground min-h-[36px] line-clamp-2">
                  {dept.description || 'No description provided.'}
                </p>
                <div className="flex items-center justify-between pt-3 border-t border-border text-xs font-semibold text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-primary" />
                    <span>Organizational Division</span>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground/80">ID: {dept.id}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Modal Dialog */}
      <Dialog
        open={openModal}
        onOpenChange={setOpenModal}
        title={editingDept ? `Edit Department: ${editingDept.name}` : 'Add Organizational Department'}
        description={
          editingDept
            ? 'Update the department name, operational code, or description.'
            : 'Define department name, code, and operational description.'
        }
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="font-semibold text-foreground block mb-1">Department Name *</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Farmer Advisory & Extension"
              required
            />
          </div>

          <div>
            <label className="font-semibold text-foreground block mb-1">Department Code *</label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. DEPT-ADV"
              className="font-mono uppercase"
              required
            />
          </div>

          <div>
            <label className="font-semibold text-foreground block mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Operational responsibilities, cluster coverage, activities..."
              className="w-full rounded-lg border border-input bg-background text-foreground p-3 text-xs focus:ring-2 focus:ring-ring focus:outline-none"
            />
          </div>

          {editingDept && (
            <div>
              <label className="font-semibold text-foreground block mb-1">Operational Status</label>
              <select
                value={active ? 'active' : 'inactive'}
                onChange={(e) => setActive(e.target.value === 'active')}
                className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="active">Active (Available for employee assignment & reporting)</option>
                <option value="inactive">Inactive (Hidden from active forms)</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
            >
              {submitting ? 'Saving...' : editingDept ? 'Save Changes' : 'Create Department'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete / Remove Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete Department"
        description="Are you sure you want to remove this department from the ERP database?"
      >
        <div className="space-y-4 text-xs">
          {deptToDelete && (
            <div className="p-4 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-xl space-y-2">
              <div className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400" /> Confirm Deletion: {deptToDelete.name} ({deptToDelete.code})
              </div>
              <p className="text-amber-800 dark:text-amber-200/90">
                Removing this department will delete its configuration record from Firestore collection.
              </p>
              <p className="text-amber-700 dark:text-amber-300/80 text-[11px]">
                Tip: If Staffs are still assigned to this department, you can deactivate it instead to keep past records intact.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => {
                setDeleteConfirmOpen(false);
                setDeptToDelete(null);
              }}
            >
              Cancel
            </Button>
            {deptToDelete?.active && (
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={async () => {
                  if (deptToDelete) {
                    await handleToggleActive(deptToDelete);
                    setDeleteConfirmOpen(false);
                  }
                }}
                className="text-amber-700 hover:bg-amber-50"
              >
                Deactivate Instead
              </Button>
            )}
            <Button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
            >
              {deleting ? 'Removing...' : 'Delete Permanently'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
