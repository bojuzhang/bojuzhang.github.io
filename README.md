# Academic Homepage

English academic website for [bojuzhang.github.io](https://bojuzhang.github.io/).

Run `npm ci` to install dependencies, `npm run dev` to preview locally, and `npm run build` to generate the GitHub Pages site in `dist/`. See the [content guide](docs/content.md) to edit a page.

## Academic CV

Edit the [LaTeX source](cv/cv.tex) and run `npm run build:cv` with pdfLaTeX installed to regenerate the [PDF](cv/cv.pdf). The homepage links to this PDF.

New files are ignored by default. The two CV files included in the repository are `cv/cv.pdf` and `cv/cv.tex`. The website build publishes the PDF.
