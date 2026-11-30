import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import toast from 'react-hot-toast'
import { Plus, X, ChevronDown } from 'lucide-react'
import { catalogAPI } from '../../services/api'
import { DEPARTMENT_SPECIALIZATIONS } from '../../data/departments'

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600'

const msg = (err, fallback) => err?.response?.data?.message || fallback

const Field = ({ label, children }) => (
  <label className="block">
    <span className="mb-1 block text-sm text-slate-600">{label}</span>
    {children}
  </label>
)

const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center" onClick={onClose}>
    <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 sm:max-w-md sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </div>
  </div>
)

const Stat = ({ label, value, note }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4">
    <div className="text-sm text-slate-500">{label}</div>
    <div className="mt-1 text-2xl font-semibold text-slate-900">{value}</div>
    {note && <div className="mt-1 text-xs text-slate-500">{note}</div>}
  </div>
)

// ---------- add department ----------
const AddDepartmentModal = ({ onClose, onSaved }) => {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [specs, setSpecs] = useState('')

  const save = useMutation(
    () => catalogAPI.createDepartment({
      name,
      description,
      specializations: specs.split(/[\n,]/).map((s) => s.trim()).filter(Boolean),
    }),
    {
      onSuccess: () => { toast.success('Department added'); onSaved(); onClose() },
      onError: (err) => toast.error(msg(err, 'Could not add the department')),
    }
  )

  return (
    <Modal title="Add department" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="space-y-3">
        <Field label="Department name"><input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Description (optional)"><input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <Field label="Specializations (optional, one per line)">
          <textarea rows="4" className={inputCls} value={specs} onChange={(e) => setSpecs(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={save.isLoading} className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60">
            {save.isLoading ? 'Saving...' : 'Add department'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ---------- archive or restore ----------
const ConfirmModal = ({ target, busy, onCancel, onConfirm }) => {
  const archiving = target.archive
  const item = target.spec || target.dept
  const kind = target.spec ? 'specialization' : 'department'

  return (
    <Modal title={`${archiving ? 'Archive' : 'Restore'} ${item.name}?`} onClose={onCancel}>
      <p className="text-sm text-slate-600">
        {archiving
          ? `This ${kind} will no longer be offered when adding doctors or staff.${item.doctors > 0 ? ` ${item.doctors} doctor${item.doctors === 1 ? '' : 's'} already have it and keep their records.` : ''} You can restore it at any time.`
          : `This ${kind} will be offered again when adding doctors or staff.`}
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Cancel</button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${archiving ? 'bg-red-600 hover:bg-red-700' : 'bg-teal-600 hover:bg-teal-700'}`}
        >
          {archiving ? 'Archive' : 'Restore'}
        </button>
      </div>
    </Modal>
  )
}

// ---------- add specialization (inside an open department) ----------
const AddSpecialization = ({ department, onSaved }) => {
  const [name, setName] = useState('')

  const save = useMutation(() => catalogAPI.addSpecialization(department._id, { name }), {
    onSuccess: () => { toast.success('Specialization added'); setName(''); onSaved() },
    onError: (err) => toast.error(msg(err, 'Could not add the specialization')),
  })

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) save.mutate() }} className="flex gap-2">
      <input className={inputCls} placeholder="New specialization" value={name} onChange={(e) => setName(e.target.value)} />
      <button type="submit" disabled={save.isLoading || !name.trim()} className="shrink-0 rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50">
        Add
      </button>
    </form>
  )
}

// ---------- page ----------
const Departments = () => {
  const queryClient = useQueryClient()
  const [openId, setOpenId] = useState(null)
  const [showArchived, setShowArchived] = useState(false)
  const [modal, setModal] = useState(null)

  const catalogQ = useQuery('catalog', () => catalogAPI.get())
  const departments = catalogQ.data?.data?.data?.departments || []
  const totals = catalogQ.data?.data?.data?.totals

  const refresh = () => {
    queryClient.invalidateQueries('catalog')
    queryClient.invalidateQueries('users')
  }

  const setStatus = useMutation(
    ({ dept, spec, archive }) => {
      const status = archive ? 'archived' : 'active'
      return spec ? catalogAPI.setSpecializationStatus(dept._id, spec._id, status) : catalogAPI.setDepartmentStatus(dept._id, status)
    },
    {
      onSuccess: (res) => { toast.success(res?.data?.message || 'Updated'); setModal(null); refresh() },
      onError: (err) => toast.error(msg(err, 'Could not update this item')),
    }
  )

  const importDefaults = useMutation(
    () => catalogAPI.importDefaults({
      departments: Object.entries(DEPARTMENT_SPECIALIZATIONS).map(([name, specializations]) => ({ name, specializations })),
    }),
    {
      onSuccess: () => { toast.success('Standard departments added'); refresh() },
      onError: (err) => toast.error(msg(err, 'Could not add the standard departments')),
    }
  )

  const shown = departments.filter((d) => showArchived || !d.archived)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Departments</h1>
          <p className="text-sm text-slate-500">Select a department to see its specializations.</p>
        </div>
        <button type="button" onClick={() => setModal({ type: 'addDept' })} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700">
          <Plus className="h-4 w-4" />Add department
        </button>
      </div>

      {totals && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Departments" value={totals.departments} note={totals.archivedDepartments ? `${totals.archivedDepartments} archived` : undefined} />
          <Stat label="Specializations" value={totals.specializations} note={totals.archivedSpecializations ? `${totals.archivedSpecializations} archived` : undefined} />
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <p className="text-xs text-slate-500">
            Doctors counts active doctors. Appointments exclude cancelled ones and count for every department and specialization the doctor has.
          </p>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-teal-600" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
            Show archived
          </label>
        </div>

        {catalogQ.isLoading ? (
          <p className="p-6 text-sm text-slate-500">Loading departments...</p>
        ) : catalogQ.isError ? (
          <p className="p-6 text-sm text-red-700">{msg(catalogQ.error, 'Departments could not be loaded. Check your connection and try again.')}</p>
        ) : departments.length === 0 ? (
          <div className="space-y-3 p-6">
            <p className="text-sm text-slate-600">No departments yet.</p>
            <button
              type="button"
              onClick={() => importDefaults.mutate()}
              disabled={importDefaults.isLoading}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {importDefaults.isLoading ? 'Adding...' : 'Add the standard departments'}
            </button>
          </div>
        ) : shown.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">All departments are archived. Select Show archived to see them.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {shown.map((d) => {
              const open = openId === d._id
              const specs = d.specializations.filter((s) => showArchived || !s.archived)
              return (
                <li key={d._id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : d._id)}
                    className="flex w-full flex-col gap-2 p-4 text-left hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-900">{d.name}</span>
                        {d.archived && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Archived</span>}
                      </div>
                      <div className="text-xs text-slate-500">
                        {d.specializations.filter((s) => !s.archived).length} specialization{d.specializations.filter((s) => !s.archived).length === 1 ? '' : 's'}
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-sm text-slate-700">
                      <span>{d.doctors} doctor{d.doctors === 1 ? '' : 's'}</span>
                      <span>{d.appointments} appointment{d.appointments === 1 ? '' : 's'}</span>
                      <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </div>
                  </button>

                  {open && (
                    <div className="space-y-3 bg-slate-50 px-4 py-4">
                      {d.description && <p className="text-sm text-slate-600">{d.description}</p>}

                      {!d.archived && <AddSpecialization department={d} onSaved={refresh} />}

                      {specs.length === 0 ? (
                        <p className="text-sm text-slate-500">No specializations yet.</p>
                      ) : (
                        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                          {specs.map((s) => (
                            <li key={s._id} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4">
                              <div className="min-w-0 flex-1 text-sm text-slate-900">
                                {s.name}
                                {s.archived && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Archived</span>}
                              </div>
                              <div className="flex items-center gap-5 text-sm text-slate-700">
                                <span>{s.doctors} doctor{s.doctors === 1 ? '' : 's'}</span>
                                <span>{s.appointments} appointment{s.appointments === 1 ? '' : 's'}</span>
                                <button
                                  type="button"
                                  onClick={() => setModal({ type: 'confirm', dept: d, spec: s, archive: !s.archived })}
                                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
                                >
                                  {s.archived ? 'Restore' : 'Archive'}
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}

                      <button
                        type="button"
                        onClick={() => setModal({ type: 'confirm', dept: d, archive: !d.archived })}
                        className={`rounded-lg border px-3 py-1.5 text-sm ${d.archived ? 'border-slate-300 text-slate-700 hover:bg-white' : 'border-red-200 text-red-700 hover:bg-red-50'}`}
                      >
                        {d.archived ? 'Restore department' : 'Archive department'}
                      </button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {modal?.type === 'addDept' && <AddDepartmentModal onClose={() => setModal(null)} onSaved={refresh} />}
      {modal?.type === 'confirm' && (
        <ConfirmModal
          target={modal}
          busy={setStatus.isLoading}
          onCancel={() => setModal(null)}
          onConfirm={() => setStatus.mutate({ dept: modal.dept, spec: modal.spec, archive: modal.archive })}
        />
      )}
    </div>
  )
}

export default Departments
