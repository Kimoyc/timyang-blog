import path from 'node:path';
import snapshot from './workers-content.json';
const collections: Record<string, Record<string, string>> = snapshot;
const key = (file: string) => path.relative(process.cwd(), file).replace(/\\/g, '/');
export default {
  existsSync: (dir: string) => Object.hasOwn(collections, key(dir)),
  readdirSync: (dir: string) => Object.keys(collections[key(dir)] ?? {}),
  readFileSync(file: string, _encoding: 'utf8') {
    const relative = key(file);
    const separator = relative.lastIndexOf('/');
    const value = collections[relative.slice(0, separator)]?.[relative.slice(separator + 1)];
    if (value === undefined) throw new Error('Missing Markdown: ' + relative);
    return value;
  },
};
