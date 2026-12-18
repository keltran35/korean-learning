// Gộp mọi file trong content/ theo thứ tự tên file thành một giáo trình.
const files = import.meta.glob('../content/*.md', { query: '?raw', import: 'default', eager: true });

export const courseMarkdown = Object.keys(files).sort().map(k => files[k]).join('\n\n');
