# Editing the homepage

Edit `data/site.json` to change the public English pages. Use one entry per paragraph in `about`. A paragraph may be a plain English string or an array mixing strings with `{ "label": "...", "url": "..." }` links. Existing text records with an `en` field also work.

## Site and profile

| Field | Purpose |
| --- | --- |
| `site.url` | Full site URL used for canonical links |
| `site.description`, `site.updated` | Homepage description and optional update date |
| `site.showPlaceholders` | Show empty sections while developing the site |
| `sections` | Enable or disable individual pages and their navigation links |
| `profile.name`, `role`, `affiliation`, `location` | Homepage heading and introduction |
| `profile.email`, `profile.links` | Email address and optional Scholar, GitHub, and ORCID URLs |
| `profile.photo`, `profile.cv` | Profile image and CV link. The current PDF is at `cv/cv.pdf` |
| `contact` | Optional introduction to the contact page |

## Section entries

| Array | Fields |
| --- | --- |
| `news` | `date` (YYYY-MM-DD), `text`, optional `url`. Put recent updates first. |
| `publications` | `title`, `authors`, `venue`, four-digit `year`. Use `url` for the paper title link and `description` for the archive summary. Set `selected` to feature a paper on the homepage with an optional short `highlight`. Other optional fields are `image`, `links`, and `bibtex`. |
| `education` | `degree`, `institution`, `period`, optional `details` list |
| `experience` | `role`, `organization`, `period`, optional `details` list. Include `course` for a teaching assistantship to list it on the homepage. |
| `projects` | `title`, `description`, optional `tags`, `image`, and `links` |
| `awards` | `title`, `period`. Listed on the Education page. Set `selected` to also show an award on the homepage. |
| `service` | `title`, `description`, `period`, optional `details` list |

Use objects with `label` and `url` for resource links. Set `site.showPlaceholders` to `false` to hide empty sections.

Use HTTPS URLs for external resources. For a new public download or image, explicitly include its path in both the root `.gitignore` exceptions and the `publicFiles` list in `scripts/build.mjs`. Place only material intended for the public website in `data/site.json`.
