const emptyMessages = {
  research: 'Research interests will appear here.',
  publications: 'No publications listed yet.',
  education: 'Education details will appear here.',
  experience: 'Research appointments will appear here.',
  projects: 'No projects listed yet.',
  awards: 'No awards listed yet.',
  service: 'Academic service will appear here.',
  news: 'No updates yet.',
  contact: 'Contact details will appear here.'
};

function empty(key) {
  return `<p class="section-empty">${emptyMessages[key]}</p>`;
}

function paragraph(value, ctx, className = '') {
  const text = ctx.txt(value);
  return text ? `<p class="${className}">${text}</p>` : '';
}

function resources(links = [], ctx) {
  return links.filter(link => link.url && ctx.txt(link.label))
    .map(link => `<a class="resource" href="${ctx.url(link.url)}">${ctx.txt(link.label)}</a>`)
    .join('');
}

function renderPaper(item, ctx, featured) {
  const title = item.url
    ? `<a href="${ctx.url(item.url)}">${ctx.txt(item.title)}</a>`
    : ctx.txt(item.title);
  const venue = [ctx.txt(item.venue), ctx.esc(item.year)].filter(Boolean).join(' · ');
  if (featured && item.highlight) {
    return `<article class="paper-record"><div class="paper-text">
      <h3>${title}</h3>
      <p class="paper-venue">${venue}</p>
      ${paragraph(item.highlight, ctx)}
    </div></article>`;
  }
  const image = item.image ? `<img class="paper-image" alt="" src="${ctx.url(item.image)}" loading="lazy">` : '';
  const abstract = ctx.txt(item.description);
  const citation = item.bibtex ? `
    <details class="paper-citation">
      <summary>BibTeX</summary>
      <pre><code>${ctx.esc(item.bibtex)}</code></pre>
      <button class="copy-citation resource" type="button" hidden>Copy BibTeX</button>
      <span class="copy-feedback" aria-live="polite"></span>
    </details>` : '';
  const links = resources(item.links, ctx);
  const abstractDetails = abstract
    ? `<details class="paper-abstract"><summary>Summary</summary><p>${abstract}</p></details>`
    : '';
  return `<article class="paper-record" data-year="${ctx.esc(item.year)}" data-selected="${item.selected === true}">
    ${image}
    <div class="paper-text">
      <h3>${title}</h3>
      ${paragraph(item.authors, ctx, 'paper-authors')}
      <p class="paper-venue">${venue}</p>
      ${abstract || links || citation ? `<div class="paper-controls">${abstractDetails}${links}${citation}</div>` : ''}
    </div>
  </article>`;
}

export function renderPapers(items, ctx, {featured = false} = {}) {
  if (!items.length) return empty('publications');
  return `<div class="paper-list">${items.map(item => renderPaper(item, ctx, featured)).join('')}</div>`;
}

function publications(ctx) {
  const { data, esc } = ctx;
  if (!data.publications.length) return empty('publications');

  const groups = new Map();
  for (const paper of data.publications) {
    const year = String(paper.year);
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(paper);
  }
  const years = [...groups.keys()].sort((a, b) => Number(b) - Number(a));
  const filters = [['all', 'All papers'], ['selected', 'Selected'],
    ...years.map(year => [year, year])];
  const buttons = filters.map(([key, label]) =>
    `<button type="button" data-filter="${esc(key)}" aria-pressed="${key === 'all'}">${esc(label)}</button>`).join('');
  const entries = years.map(year => `
    <section class="year-group" aria-label="${esc(year)}">
      <h2>${esc(year)}</h2>
      ${renderPapers(groups.get(year), ctx)}
    </section>`).join('');
  return `<div class="publication-archive">
    ${data.publications.length > 1 ? `<div class="paper-filters" role="group" aria-label="Filter publications" hidden>${buttons}</div>` : ''}
    ${entries}
    <p class="filter-empty section-empty" role="status" hidden>No matching publications.</p>
  </div>`;
}

function records(key, ctx) {
  const { data, txt } = ctx;
  const fields = {
    education: ['degree', 'institution'],
    experience: ['role', 'organization'],
    awards: ['title', 'description'],
    service: ['title', 'description']
  };
  const [title, subtitle] = fields[key];
  if (!data[key].length) return empty(key);
  return data[key].map(item => {
    const details = (item.details || []).map(txt).filter(Boolean);
    const primary = txt(item[title]) || txt(item[subtitle]);
    return `<article class="archive-row">
      <div class="archive-date">${txt(item.period)}</div>
      <div class="archive-body">
        ${primary ? `<h2>${primary}</h2>` : ''}
        ${txt(item[title]) ? paragraph(item[subtitle], ctx, 'archive-subtitle') : ''}
        ${details.length ? `<ul>${details.map(detail => `<li>${detail}</li>`).join('')}</ul>` : ''}
      </div>
    </article>`;
  }).join('');
}

function news(ctx) {
  const { data, esc, txt, url } = ctx;
  if (!data.news.length) return empty('news');
  return data.news.map(item => `
    <article class="archive-row news-entry">
      <time class="archive-date" datetime="${esc(item.date)}">${esc(item.date)}</time>
      <p>${item.url ? `<a href="${url(item.url)}">${txt(item.text)}</a>` : txt(item.text)}</p>
    </article>`).join('');
}

function research(ctx) {
  if (!ctx.data.research.length) return empty('research');
  return ctx.data.research.map(item => `<article class="research-entry">
    <h2>${ctx.txt(item.title)}</h2>${paragraph(item.description, ctx)}
    ${item.links?.length ? `<div class="resource-row">${resources(item.links, ctx)}</div>` : ''}
  </article>`).join('');
}

function projects(ctx) {
  if (!ctx.data.projects.length) return empty('projects');
  const cards = ctx.data.projects.map(item => {
    const tags = (item.tags || []).map(ctx.txt).filter(Boolean);
    const links = resources(item.links, ctx);
    return `<article class="project-card">
      ${item.image ? `<img alt="" src="${ctx.url(item.image)}" loading="lazy">` : ''}
      <div class="project-card-body">
        <h2>${ctx.txt(item.title)}</h2>
        ${paragraph(item.description, ctx)}
        ${tags.length ? `<ul class="project-tags">${tags.map(tag => `<li>${tag}</li>`).join('')}</ul>` : ''}
        ${links ? `<div class="resource-row">${links}</div>` : ''}
      </div>
    </article>`;
  });
  return `<div class="project-index">${cards.join('')}</div>`;
}

function contact(ctx) {
  const { data, txt, url, esc } = ctx;
  const { profile } = data;
  const rows = [];
  if (profile.email) rows.push(['Email', `<a href="${url('mailto:' + profile.email)}">${esc(profile.email)}</a>`]);
  if (txt(profile.location)) rows.push(['Location', txt(profile.location)]);
  for (const [key, label] of [['scholar', 'Google Scholar'], ['github', 'GitHub'], ['orcid', 'ORCID']]) {
    const link = profile.links[key];
    if (link) rows.push([label, `<a href="${url(link)}">${esc(link)}</a>`]);
  }
  const intro = paragraph(data.contact, ctx, 'contact-intro');
  if (!rows.length) return intro || empty('contact');
  return `${intro}<dl class="contact-details">${rows.map(([label, value]) =>
    `<div class="archive-row"><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

export function renderSection(key, ctx) {
  switch (key) {
    case 'research': return research(ctx);
    case 'publications': return publications(ctx);
    case 'projects': return projects(ctx);
    case 'news': return news(ctx);
    case 'contact': return contact(ctx);
    case 'education':
    case 'experience':
    case 'awards':
    case 'service': return records(key, ctx);
    default: throw new Error(`Unknown section: ${key}`);
  }
}
