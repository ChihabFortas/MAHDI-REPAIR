# How to set up the Claude Project "Mahdi Repair"

One project, four roles, one shared database. Every role reads the same shared context, then follows its own role file.

## Steps (claude.ai → Projects → Create project)

1. **Name**: `Mahdi Repair` · **Description**: "Repair-shop management app (repairs, stock, sales, online shop) — developer, inventory manager, technician and online shop manager."
2. **Custom instructions** (the "Set project instructions" box): paste the whole content of `01-PROJECT-INSTRUCTIONS.md`.
3. **Project knowledge** (Add content → Upload files): upload
   - `02-SHARED-CONTEXT.md` (everyone)
   - `03-ROLE-DEVELOPER.md`
   - `04-ROLE-INVENTORY-MANAGER.md`
   - `05-ROLE-TECHNICIAN.md`
   - `06-ROLE-ONLINE-SHOP-MANAGER.md`
   - optional for the developer role: the repository's `README.md` and `firestore.rules` (they change often — re-upload after big updates).
4. **Start a chat with the role** in the first message, e.g.
   - `/dev Add a supplier column to the receiving notes list`
   - `/stock How do I do the monthly stock count?`
   - `/tech Phone draws 0.6 A fixed on the power supply, what next?`
   - `/shop Write product descriptions for the iPhone 11 screens`
   Without a tag, Claude asks which role you are.

## Keeping it up to date

- After each merged update, ask the developer role: "update 02-SHARED-CONTEXT.md for the changes" and re-upload the file.
- Never upload: PME Pro backups (`.gbk`, `.fdb`), `pme-import.json`, app backups (`mahdi-repair-backup-*.json`), customer lists, balances or passwords. The project is for how the shop works, not for its private data.

## Optional: separate projects per person

If each person should only see their own role, make one project per role: same `02-SHARED-CONTEXT.md` in each, the matching role file, and in the custom instructions keep only that role's section of `01-PROJECT-INSTRUCTIONS.md`.
