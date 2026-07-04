// Pure helpers over the non-secret entry list. No Tauri, no secrets — unit
// tested in isolation. Entries arrive from the `list_entries`/`open_vault`
// commands as EntryDto: { id, title, username, url, display_path,
// attachment_names }. We derive `group_path` from display_path so the store
// stays decoupled from whether the backend sends it explicitly.

/// Group segments of an entry (everything before the leaf title in its path).
export function groupPath(entry) {
  const segs = entry.display_path.split('/');
  return segs.slice(0, -1);
}

/// Build a nested group tree with per-node counts (recursive: a group's count
/// includes its descendants). Returns an array of root-level nodes:
/// { name, path, count, children }.
export function buildTree(entries) {
  const root = { name: '', path: '', count: 0, children: {} };
  for (const e of entries) {
    let node = root;
    node.count += 1;
    const acc = [];
    for (const seg of groupPath(e)) {
      acc.push(seg);
      if (!node.children[seg]) {
        node.children[seg] = { name: seg, path: acc.join('/'), count: 0, children: {} };
      }
      node = node.children[seg];
      node.count += 1;
    }
  }
  const toArr = (n) => ({
    name: n.name,
    path: n.path,
    count: n.count,
    children: Object.values(n.children).map(toArr),
  });
  return toArr(root).children;
}

/// Filter entries by selected group and a free-text query. `group` is a group
/// path, or the sentinel '__all'. The query matches title/username/url/path,
/// case-insensitively; protected values are never in scope (they aren't in
/// the summary). Returns a new array, input order preserved.
export function filterEntries(entries, group, query) {
  let out = entries;
  if (group && group !== '__all') {
    out = out.filter((e) => {
      const gp = groupPath(e).join('/');
      return gp === group || gp.startsWith(`${group}/`);
    });
  }
  const q = (query || '').trim().toLowerCase();
  if (q) {
    out = out.filter(
      (e) =>
        e.display_path.toLowerCase().includes(q) ||
        (e.username || '').toLowerCase().includes(q) ||
        (e.url || '').toLowerCase().includes(q),
    );
  }
  return out;
}
