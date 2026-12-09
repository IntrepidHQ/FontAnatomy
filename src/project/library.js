const KEY = 'craydl-project-library-v1'

function read() {
  try {
    const raw = window.localStorage.getItem(KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function write(list) {
  try { window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, 60))) } catch { /* storage may be unavailable */ }
  return list
}

export function listProjects() {
  return read().sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
}

export function saveProject(project) {
  const entry = { ...project, id: project.id || `project-${Date.now()}`, savedAt: Date.now() }
  const list = read().filter((item) => item.id !== entry.id)
  return write([entry, ...list])
}

export function removeProject(id) {
  return write(read().filter((item) => item.id !== id))
}

export function duplicateProject(entry) {
  const copy = {
    ...entry,
    id: `project-${Date.now()}`,
    name: `${entry.name || 'Untitled'} copy`,
    familyName: '',
    savedAt: Date.now(),
    updatedAt: new Date().toISOString(),
    versions: [],
  }
  return write([copy, ...read()])
}

// ---- Rename + trash (Job 3, Dec 9) -------------------------------------
// Rename keeps the saved time — renaming is not a content edit.
export function renameProject(id, name) {
  const clean = (name || '').trim()
  if (!clean) return read()
  return write(read().map((item) => (item.id === id ? { ...item, name: clean } : item)))
}

const TRASH_KEY = 'craydl-project-trash-v1'

function readTrash() {
  try {
    const raw = window.localStorage.getItem(TRASH_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function writeTrash(list) {
  try { window.localStorage.setItem(TRASH_KEY, JSON.stringify(list.slice(0, 60))) } catch { /* ignore */ }
  return list
}

export function listTrash() {
  return readTrash().sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0))
}

// Delete moves the project to the trash (recoverable); it does not erase it.
export function trashProject(id) {
  const list = read()
  const entry = list.find((item) => item.id === id)
  if (!entry) return list
  write(list.filter((item) => item.id !== id))
  writeTrash([{ ...entry, deletedAt: Date.now() }, ...readTrash()])
  return read()
}

export function restoreProject(id) {
  const trashed = readTrash().find((item) => item.id === id)
  if (!trashed) return listProjects()
  writeTrash(readTrash().filter((item) => item.id !== id))
  const { deletedAt: _deletedAt, ...entry } = trashed
  return saveProject(entry)
}

export function deleteForever(id) {
  return writeTrash(readTrash().filter((item) => item.id !== id))
}
