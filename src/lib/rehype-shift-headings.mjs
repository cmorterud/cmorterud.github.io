// Posts were written with "# Introduction" style headings, but the page title
// is the only <h1>. Shift every heading in post bodies (not pages) down one level.
export function rehypeShiftHeadings() {
  return (tree, file) => {
    if (!String(file?.path ?? '').includes('/content/posts/')) return;
    const walk = (node) => {
      if (node.type === 'element' && /^h[1-5]$/.test(node.tagName)) {
        node.tagName = 'h' + (Number(node.tagName[1]) + 1);
      }
      (node.children || []).forEach(walk);
    };
    walk(tree);
  };
}
