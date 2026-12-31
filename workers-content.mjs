import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const directories = ['posts', 'chatters', 'posts/moments', 'moments', 'app/about'];
const collections = Object.fromEntries(directories.filter(dir => existsSync(dir)).map(dir => [dir, Object.fromEntries(readdirSync(dir).filter(file => file.endsWith('.md')).map(file => [file, readFileSync(dir + '/' + file, 'utf8')]))]));
writeFileSync('workers-content.json', JSON.stringify(collections));
