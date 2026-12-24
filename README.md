# Garvit Badjatya, portfolio

A plain HTML, CSS and JavaScript site. There is nothing to install and no build step.

## Put it online

1. Unzip the folder.
2. In GitHub Desktop: File, Add Local Repository, choose this folder, click "create a repository", then Commit and Publish. (The GitHub website only takes 100 files at a time, and there are about 280 here.)
3. On vercel.com: Add New, Project, and import the repository. Leave Framework Preset on "Other" and Build Command empty. Click Deploy.

After that, every push to GitHub updates the site.

## Add the details

Open `details.js` and fill in the email, city, Instagram, LinkedIn and portrait. Anything left empty is not shown.

## Change things later

- About text: `about.html`
- Add a video: put the file in `assets/videos` (under 100 MB, GitHub's limit) and copy one `<div class="vid">` line in `cinematography.html`. Use `class="vid"` for 16:9 and `class="vid tall"` for 9:16. The rows arrange themselves for any number.
- Each page is its own file: `index.html` is Web banners, then `emailers.html`, `posts.html`, `print.html`, `ugc-videos.html`, `strategy.html`, `cinematography.html` and `about.html`.

Opening the files by double-clicking will not work properly. To see the site on your computer, run `npx serve` in this folder.
