'use strict';
/** Client projects: the list, and the form for one. */
const { html, raw, shell, token, problem, input } = require('./shell');
const { services } = require('../content');

const photo = (image, alt = '') => html`<img src="/media/${image.file}" width="${image.width}" height="${image.height}" alt="${alt}" loading="lazy">`;

function list({ projects, notice, fresh, csrf }) {
  const live = projects.filter((p) => p.published && p.image).length;
  const body = html`<header class="title"><h1 class="huge">Work</h1><a class="btn" href="/admin/work/new">Add a project</a></header>
${projects.length ? html`<p class="lead">${live ? 'Published projects come first on your Work page. The Kairi Pop sample follows them.' : 'Nothing is published yet, so your Work page shows the Kairi Pop sample.'}${live && live < 3 ? ` Publish ${3 - live} more and they take its place on the home page too.` : ''}</p>
<ul class="projects">${projects.map((p, i) => html`<li class="project"><a href="/admin/work/${p.id}">${p.image ? photo(p.image) : html`<span class="project__none">No picture yet</span>`}<b>${p.client}</b><span>${p.title}</span></a>
  <div class="project__foot"><span class="stage stage--${p.published ? 'won' : 'lost'}">${p.published ? 'On the website' : 'Hidden'}</span>${i ? html`<form method="post" action="/admin/work/${p.id}/front">${token(csrf)}<button class="link" type="submit">Show first</button></form>` : ''}</div></li>`)}</ul>`
    : html`<div class="empty"><p class="big">Show the work you have done for clients.</p><p>One good photo and two lines about each are enough. Until then your Work page shows the Kairi Pop sample.</p></div>`}`;
  return shell({ title: 'Work', tab: 'work', body, notice, fresh });
}

function form({ project = {}, id = '', errors = {}, notice, fresh, csrf }) {
  const v = (key) => project[key] || '';
  const chosen = [].concat(project.services || []);
  const body = html`<p class="back"><a href="/admin/work">All projects</a></p>
<header class="title"><h1 class="huge">${id ? v('client') || 'Project' : 'Add a project'}</h1></header>
${Object.keys(errors).length ? html`<p class="notice notice--bad" role="alert">Not saved yet. Check the boxes marked below${errors.image && !project.image ? '' : ' and choose the picture again if you had just added one'}.</p>` : ''}
<form class="stack stack--wide" method="post" action="/admin/work${id ? `/${id}` : ''}" data-project>${token(csrf)}
  <div class="row-field"><span class="label" id="image-label">Picture</span><p class="fine" id="help-image">A clear photo or screenshot, wider than it is tall if you can.</p>
    <div class="drop" data-drop><div class="drop__view" data-drop-view>${project.image ? photo(project.image, 'The picture used now') : ''}</div>
      <label class="btn btn--line drop__pick"><input type="file" accept="image/*" data-drop-file aria-labelledby="image-label" aria-describedby="help-image error-image"><span data-drop-label>${project.image ? 'Choose another' : 'Choose a photo'}</span></label></div>
    <input type="hidden" name="image_data" value="" data-drop-data><p class="error" id="error-image" data-drop-error>${errors.image || ''}</p><noscript><p class="fine">Adding a picture needs JavaScript.</p></noscript></div>
  ${input({ name: 'client', label: 'Client', value: v('client'), errors, attrs: 'maxlength="80" required autocomplete="off"' })}
  ${input({ name: 'title', label: 'What you made', value: v('title'), errors, attrs: 'maxlength="120" required autocomplete="off" placeholder="A new website and launch film"' })}
  <div class="row-field"><label class="label" for="f-text">Two or three lines about it <span class="label__note">optional</span></label><textarea class="field" id="f-text" name="text" rows="4" maxlength="600" placeholder="What they needed, and what changed">${v('text')}</textarea></div>
  <fieldset class="chips"><legend class="label">Services used</legend>${services.map((s) => html`<label class="chip"><input type="checkbox" name="services" value="${s.slug}"${chosen.includes(s.slug) ? raw(' checked') : ''}><span>${s.name}</span></label>`)}${problem(errors, 'services')}</fieldset>
  ${input({ name: 'url', label: 'Link to see it', note: 'optional', value: v('url'), errors, type: 'text', help: 'The website, or the video on YouTube or Instagram.', attrs: 'inputmode="url" maxlength="300" autocapitalize="none" spellcheck="false" autocomplete="off"' })}
  <div class="row-field"><label class="tick"><input type="checkbox" name="agreed" value="1"${project.agreed ? raw(' checked') : ''}><span>The client is happy for us to show this</span></label>${problem(errors, 'agreed')}
  <label class="tick"><input type="checkbox" name="published" value="1"${project.published ? raw(' checked') : ''}><span>Show it on the website</span></label></div>
  <button class="btn btn--big" type="submit" data-busy="Saving">Save</button>
</form>
${id ? html`<form class="erase" method="post" action="/admin/work/${id}/erase" data-sure="Erase this project and its picture? This cannot be undone.">${token(csrf)}<button class="link" type="submit">Erase this project</button></form>` : ''}`;
  return shell({ title: id ? v('client') || 'Project' : 'Add a project', tab: 'work', body, notice, fresh });
}

module.exports = { list, form };
