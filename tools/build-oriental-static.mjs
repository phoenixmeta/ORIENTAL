import {cpSync, mkdirSync} from 'node:fs';
import {resolve} from 'node:path';

const source = resolve('apps/oriental-web');
const destination = resolve('dist/oriental');
mkdirSync(destination, {recursive:true});
cpSync(source, destination, {recursive:true, force:true});
console.log(`Built static Oriental site at ${destination}`);
