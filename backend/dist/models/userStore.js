import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/env.js';
export function toPublicUser(user) {
    return {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        createdAt: user.createdAt,
    };
}
let writeQueue = Promise.resolve();
async function ensureStoreFile() {
    const dir = path.dirname(config.usersDbPath);
    await fs.mkdir(dir, { recursive: true });
    try {
        await fs.access(config.usersDbPath);
    }
    catch {
        const initial = { users: [] };
        await fs.writeFile(config.usersDbPath, JSON.stringify(initial, null, 2), 'utf8');
    }
}
async function readUsers() {
    await ensureStoreFile();
    const raw = await fs.readFile(config.usersDbPath, 'utf8');
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed.users) ? parsed.users : [];
    }
    catch {
        return [];
    }
}
async function writeUsers(users) {
    await ensureStoreFile();
    const tempPath = `${config.usersDbPath}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify({ users }, null, 2), 'utf8');
    await fs.rename(tempPath, config.usersDbPath);
}
export async function findUserByEmail(email) {
    const normalized = email.trim().toLowerCase();
    const users = await readUsers();
    return users.find((u) => u.email === normalized) ?? null;
}
export async function findUserById(id) {
    const users = await readUsers();
    return users.find((u) => u.id === id) ?? null;
}
export function createUser(input) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const task = writeQueue.then(async () => {
        const users = await readUsers();
        if (users.some((u) => u.email === normalizedEmail)) {
            const err = new Error('Email is already registered');
            err.statusCode = 409;
            throw err;
        }
        const user = {
            id: crypto.randomUUID(),
            fullName: input.fullName.trim(),
            email: normalizedEmail,
            passwordHash: input.passwordHash,
            createdAt: new Date().toISOString(),
        };
        users.push(user);
        await writeUsers(users);
        return user;
    });
    writeQueue = task.then(() => undefined, () => undefined);
    return task;
}
