# Going online: the short version (2026-11-14)

The long version (Firebase, databases, XAMPP) is still on your Desktop: `Reports 2026-11-13`, file 4.

## 1. Save the code to GitHub
Your repository exists and is private: `github.com/hamzaaahmad67-png/AGE-OF-Mythology`, branch `milestone-1`.

- With Claude: say **"commit and push"**, then **"merge milestone-1 into main"**.
- By hand, in the VS Code terminal:
  ```
  git add -A
  git commit -m "what changed"
  git push
  git checkout main
  git merge milestone-1
  git push
  ```

GitHub stores the code. It doesn't give the game a link: that's step 2.

## 2. Put it online: the free choices
| Option | Good for | Private repository? | Effort |
|---|---|---|---|
| **GitHub Pages** | **Now.** One link, updates on every push | Yes, with GitHub Pro (in your Student Pack). The site itself is public | 10 minutes |
| **Firebase Hosting** | **Later**, when accounts and the leaderboard come (same account) | Yes | 30 minutes, needs Node.js |
| Cloudflare Pages | Many visitors (no download limit) | Yes | 15 minutes |
| Netlify Drop | A link in one minute: drag the `game` folder onto `app.netlify.com/drop` | No repository needed | 1 minute |
| itch.io | A game page with comments | Upload a zip of `game` | 10 minutes |

My suggestion: **GitHub Pages now, Firebase Hosting when the backend starts.**

## 3. GitHub Pages, step by step
The game is in the `game` folder, not at the top of the repository, so it's published with a small GitHub
Actions file. That also keeps your notes and docs off the site.
1. `github.com/settings/billing`: check your plan says **Pro** (the Student Pack gives it).
2. Repository → **Settings → Pages → Source: GitHub Actions**.
3. Choose **Static HTML → Configure**. In the file it shows, change two lines:
   - `path: '.'` → `path: 'game'`
   - `branches: ["main"]` → the branch you publish (`main` after the merge)
4. **Commit changes.** Wait a minute (the **Actions** tab shows a green check).
5. The link: `https://hamzaaahmad67-png.github.io/AGE-OF-Mythology/`

Every push to that branch updates the site.

## 4. The Student Pack: what helps here
- **GitHub Pro**: Pages from a private repository.
- **A free domain for one year** (Namecheap `.me`, Name.com, `.tech`). Optional. After year one it renews at
  the normal price.
- Not needed: the cloud credits. The game has no server.
- Offers change: `education.github.com/pack`.


The faction emblems (`assets/factions/`) are ours. Check where your own new pictures come from too
(`sandstorm.jpg`, `bad_wather.jpg`, the Assyrian ones).

Two more things:
- **Capital letters matter online.** `"Assyrian Spearman.png"` in `cards.js` must match the file's name exactly.
  Windows forgives a wrong capital, a web server doesn't.
- **Big pictures are slow.** `bad_wather.jpg` is 2.9 MB and the Assyrian pictures about 0.6 MB each; a card
  picture should be about 40 KB (350 x 500).

## Sources
- [GitHub Docs: publishing source for Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Publishing a folder other than docs with GitHub Actions (DEV)](https://dev.to/vast-cow/publishing-a-non-docs-folder-with-github-pages-using-github-actions-5em1)
- [GitHub Student Developer Pack](https://education.github.com/pack)
- [Name.com: Student Developer Pack](https://www.name.com/support/articles/360036364834-signing-up-for-github-student-developer-pack)
- [Static hosting compared, 2026](https://playcode.io/blog/where-to-host-a-static-website)
