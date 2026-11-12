# Planner

Open **index.html** in a regular browser window. This static student planner can also be served by any static host. The planner and its fonts work offline. Embedded widgets need an internet connection.

## Everyday use

- **Add work** only needs a title. Add a class and choose a type to filter homework, projects, tests, quizzes, and study sessions.
- **Due date** is the deadline. **Work on** is the day you intend to start or study. Type a date such as `11/20/2026`, `Monday`, or `next Thursday`, or use the calendar icon. A weekday alone means its next occurrence, including today. “Next” uses the following Monday–Sunday week. Use the lightning button to move the work session to today. A star keeps the item in Starred work. You can also filter for all open starred or high-priority work.
- **Today** shows planned work, deadlines, overdue work, and unfinished plans. **Week** and **Month** are date-grouped lists. **Calendar** lets you select a day to see its agenda. **All work** includes undated and completed items.
- Click a title to edit it. Use the notes area for links, time estimates, or a checklist. Use separate Study session entries when you want to prepare for a test over multiple days.
- Use **N** to add work and **/** to search from the planner. Use **Clear samples** when you’re ready to start. Any example you edit or act on becomes your own item. Unused sample classes are cleared too.
- In **Settings**, use the trash icon beside a class to delete it. Its work becomes unassigned unless you check **Also delete its work**. Choose a light or dark palette, or upload a background image. To embed a widget, paste its HTTPS embed link or iframe code. Check **Hide title** for a widget with no visible name. The widget’s provider controls whether it will load in an iframe. Use the open-in-new-tab button when a provider blocks embedding or requires a sign-in.
- **Export backup** saves assignments, classes, settings, and widget links as a JSON file. **Import backup** replaces the current planner after confirmation. The app folder can sync through iCloud. Without Sync, assignments stay in the browser profile for that file or site address.

## Sync between devices

1. Open **Settings → Manage sync** and choose **Create sync key**. Save the key somewhere private.
2. On another device, open the planner and choose **Use an existing key**. Enter your key to load the synced copy.
3. Changes sync automatically while the planner is open and connected. If both devices make edits before they can sync, the copy with the latest edit time wins. Keep device clocks accurate. **Sync now** checks immediately.

The server keeps one compressed, encrypted copy. The sync key can read and change that planner. It stays in the browser when connected and is excluded from backup files. Disconnecting keeps your local planner and removes the key from this browser.

Sync uses the `/api/planner-sync` route in somestuffserver. The server must be deployed with persistent Redis configured before devices can connect.

## Design references

- Separating the work date from the deadline gives students a place to make a concrete plan. The cited field experiment tested date-and-time planning prompts in a different setting. [Milkman et al., planning prompts](https://www.pnas.org/doi/full/10.1073/pnas.1103170108)
- Study sessions can be spread over several days, with a checklist for practice questions or recall. [Dunlosky et al., learning techniques review](https://acs.ist.psu.edu/ist521/dunloskyRMNW13.pdf) · [Roediger and Karpicke, retrieval practice experiment](https://pubmed.ncbi.nlm.nih.gov/16507066/)
- Visible filters, a way to undo deletion or completion, keyboard focus indicators, and native modal dialogs support everyday navigation and recovery. [Nielsen’s usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [WAI dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
