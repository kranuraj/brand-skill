# Installer for the /brand skill

This folder is an installer. Whatever the user types first ("hi" is fine), install the skill. Do nothing else first.

1. Find the source: the `brand` folder next to this file. It must contain `SKILL.md`. If it is missing, say the download looks incomplete and stop.
2. Find the target: `~/.claude/skills/brand`. The home folder is `$HOME` on macOS and Linux, `%USERPROFILE%` on Windows (for example `C:\Users\<name>\.claude\skills\brand`). Create `~/.claude/skills` if it does not exist.
3. If the target already exists, ask once: "A /brand skill is already installed. Replace it with this version? (yes/no)". On no, stop and say nothing was changed.
4. Copy the whole `brand` folder to the target, replacing the old one on yes. Use the user's shell:
   - macOS / Linux: `mkdir -p ~/.claude/skills && rm -rf ~/.claude/skills/brand && cp -R ./brand ~/.claude/skills/brand`
   - Windows PowerShell: `New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null; Remove-Item -Recurse -Force "$HOME\.claude\skills\brand" -ErrorAction SilentlyContinue; Copy-Item -Recurse .\brand "$HOME\.claude\skills\brand"`
   Only remove the old folder after the user said yes in step 3.
5. Check that `~/.claude/skills/brand/SKILL.md` and `~/.claude/skills/brand/brands/manifest.json` exist. If not, say what failed.
6. Reply in two lines:
   - "Installed /brand in ~/.claude/skills/brand."
   - "Open any folder and type /brand <your business and what it does>. Or /brand check to judge a brand you already have."

Do not edit any file in this folder or in the skill. Do not run the skill here: this folder is not an app.
