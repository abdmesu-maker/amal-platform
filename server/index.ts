import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import { createPool } from './db';
import { createApp } from './app';

const pool = createPool();
const api = createApp(pool);

if (fs.existsSync(path.resolve(process.cwd(), 'dist'))) {
  api.use(express.static(path.resolve(process.cwd(), 'dist')));
  api.get('/m/:slug', (_req, res) => res.sendFile(path.resolve(process.cwd(), 'dist/index.html')));
  api.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.resolve(process.cwd(), 'dist/index.html'));
  });
}

const port = Number(process.env.PORT || 3001);
api.listen(port, '0.0.0.0', () => console.log(`AMAL API listening on ${port}`));
