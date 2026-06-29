import type { TreeNode, SearchResult } from '../types';

export function searchTree(tree: TreeNode, query: string): SearchResult[] {
  const results: SearchResult[] = [];
  const q = query.toLowerCase().trim();
  if (!q) return results;

  function search(node: TreeNode) {
    const p = node.person;
    const fields: Array<[string, string]> = [
      ['שם', `${p['First Name']} ${p['Last Name']}`],
      ['תפקיד', p['Job Title']],
      ['חטיבה', p.Division],
      ['אגף', p.Unit],
      ['תחום', p.Domain],
      ['צוות', p.Team],
      ['אימייל', p.Email],
      ['הערות', p.Notes],
    ];

    for (const [fieldName, fieldValue] of fields) {
      if (fieldValue && fieldValue.toLowerCase().includes(q)) {
        results.push({
          node,
          matchField: fieldName,
          matchText: fieldValue,
        });
        break;
      }
    }

    for (const child of node.children) {
      search(child);
    }
  }

  search(tree);
  return results;
}
