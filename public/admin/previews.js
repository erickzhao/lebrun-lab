/*
 * Preview templates for the CMS's right-hand pane, so an entry is previewed
 * in the site's own layout and type rather than Decap's unstyled default.
 *
 * Loaded by src/pages/admin/index.astro after decap-cms.js (which provides
 * window.CMS and window.h) and before CMS.init. The markup mirrors the Astro
 * pages, using the class names global.css and preview.css style. These are a
 * preview only: what is published is still built by the Astro templates, so if
 * a page's layout changes, update the matching template here too.
 *
 * Nothing here reads or writes fields beyond those config.yml declares.
 */
;(function () {
  var CMS = window.CMS
  var h = window.h
  if (!CMS || !h) return

  /* Same format as the site: "30 September 2018", read in UTC. */
  var dateFormat = new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })

  function formatDate(value) {
    if (!value) return ''
    var date = value instanceof Date ? value : new Date(value)
    return isNaN(date.valueOf()) ? '' : dateFormat.format(date)
  }

  function field(entry, name) {
    var value = entry.getIn(['data', name])
    return typeof value === 'string' ? value.trim() : value
  }

  function toArray(value) {
    if (!value) return []
    if (typeof value.toJS === 'function') return value.toJS()
    return Array.isArray(value) ? value : []
  }

  function asset(props, path) {
    if (!path) return ''
    var proxy = props.getAsset(path)
    return proxy ? proxy.toString() : path
  }

  function eyebrow(text) {
    return h('p', { className: 'eyebrow meta' }, text)
  }

  /* The accent-ruled header every inner page opens with (PageIntro.astro). */
  function intro(label, title, subtitle, opts) {
    opts = opts || {}
    return h(
      'div',
      { className: 'intro-band' },
      h(
        'div',
        { className: 'page' + (opts.measure ? ' page--measure' : '') },
        h(
          'div',
          { className: 'intro' },
          label && eyebrow(label),
          title && h('h1', null, title),
          subtitle &&
            h('p', { className: 'intro-sub' + (opts.display ? ' is-display' : '') }, subtitle)
        )
      )
    )
  }

  function proseBand(body, extraClass) {
    return h(
      'section',
      { className: 'page page--measure band' },
      h('div', { className: 'prose' + (extraClass ? ' ' + extraClass : '') }, body)
    )
  }

  /* ------------------------------------------------------------- news ---- */

  var LEAD_THRESHOLD = 300

  function NewsPreview(props) {
    var entry = props.entry
    var title = field(entry, 'title')
    var description = field(entry, 'description') || ''
    var paragraphs = description
      .split(/\n+/)
      .map(function (p) {
        return p.trim()
      })
      .filter(Boolean)
    var date = formatDate(entry.getIn(['data', 'date']))

    return h(
      'div',
      null,
      h(
        'header',
        { className: 'page page--measure post-head' },
        h(
          'div',
          null,
          h(
            'p',
            { className: 'eyebrow meta' },
            h('span', { className: 'back' }, '← News'),
            date ? ' · ' + date : null
          ),
          h('h1', null, title),
          paragraphs.length > 0 &&
            h(
              'div',
              { className: 'post-sub' + (description.length > LEAD_THRESHOLD ? ' is-lead' : '') },
              paragraphs.map(function (p, i) {
                return h('p', { key: i }, p)
              })
            )
        )
      ),
      proseBand(props.widgetFor('body'))
    )
  }

  /* --------------------------------------------------------- research ---- */

  function extension(path) {
    var match = /\.([a-z0-9]+)(?:[?#]|$)/i.exec(path || '')
    return match ? match[1].toUpperCase() : 'FILE'
  }

  function ResearchPreview(props) {
    var entry = props.entry
    var title = field(entry, 'title')
    var subtitle = field(entry, 'subtitle')
    var image = field(entry, 'headerImage')
    var tags = toArray(entry.getIn(['data', 'tags'])).filter(Boolean)
    var files = toArray(entry.getIn(['data', 'files'])).filter(function (f) {
      return f && f.file
    })

    return h(
      'div',
      null,
      image && h('div', { className: 'figure-wide' }, h('img', { src: asset(props, image), alt: '' })),
      h(
        'header',
        { className: 'page page--measure post-head' },
        h(
          'div',
          null,
          h('p', { className: 'eyebrow meta' }, h('span', { className: 'back' }, '← Research'), ' · Project'),
          h('h1', null, title),
          subtitle && h('p', { className: 'post-sub' }, subtitle),
          tags.length > 0 &&
            h(
              'p',
              { className: 'tags meta' },
              tags.map(function (tag, i) {
                return [
                  i > 0 ? h('span', { className: 'sep', key: 's' + i }, '·') : null,
                  h('span', { key: 't' + i }, tag),
                ]
              })
            )
        )
      ),
      h(
        'section',
        { className: 'page page--measure band' },
        h('div', { className: 'prose' }, props.widgetFor('body')),
        files.length > 0 &&
          h(
            'section',
            { className: 'attachments' },
            eyebrow('Attachments'),
            h(
              'div',
              { className: 'rule-list' },
              files.map(function (f, i) {
                var name = (f.name || '').trim() || decodeURIComponent(String(f.file).split('/').pop())
                return h(
                  'span',
                  { className: 'quiet attachment', key: i },
                  h('span', null, name),
                  h('span', { className: 'meta' }, extension(f.file))
                )
              })
            )
          )
      )
    )
  }

  /* ------------------------------------------------------------ pages ---- */

  function contentPage(label, opts) {
    opts = opts || {}
    return function ContentPagePreview(props) {
      var entry = props.entry
      return h(
        'div',
        null,
        intro(label, field(entry, 'title'), field(entry, 'subtitle'), {
          measure: true,
          display: opts.citations,
        }),
        opts.noBody ? null : proseBand(props.widgetFor('body'), opts.citations ? 'prose--citations' : '')
      )
    }
  }

  /*
   * The real homepage pulls the research rail and the latest news from their
   * collections and lifts the bold opening line into the masthead. The preview
   * shows the parts this entry controls: the lead image, its caption, and the
   * body as written.
   */
  var DEFAULT_LEAD_IMAGE = '/img/new panoramic glen-blue-sky - low res.jpg'

  function HomePreview(props) {
    var entry = props.entry
    var image = field(entry, 'headerImage')
    var caption = field(entry, 'headerCaption')
    return h(
      'div',
      null,
      h(
        'figure',
        { style: { margin: 0 } },
        h(
          'div',
          { className: 'figure-wide' },
          h('img', { src: image ? asset(props, image) : DEFAULT_LEAD_IMAGE, alt: '' })
        ),
        h(
          'figcaption',
          { className: 'page' },
          h(
            'div',
            { className: 'figure-caption' },
            h('span', { className: 'meta' }, caption || ''),
            h('span', { className: 'meta' }, 'Lebrun Lab')
          )
        )
      ),
      h('section', { className: 'page' }, h('div', { className: 'masthead-panel' }, h('h1', null, 'Lebrun Laboratory'))),
      proseBand(props.widgetFor('body'))
    )
  }

  function PrincipalInvestigatorPreview(props) {
    var entry = props.entry
    var title = field(entry, 'title')
    var headshot = field(entry, 'headshot')
    return h(
      'div',
      null,
      intro('Lab', title, field(entry, 'subtitle'), { measure: true }),
      h(
        'section',
        { className: 'page page--measure band' },
        headshot &&
          h('figure', { className: 'headshot' }, h('img', { src: asset(props, headshot), alt: title || '' })),
        h('div', { className: 'prose' }, props.widgetFor('body'))
      )
    )
  }

  /* Same groups and order as team.astro. */
  var GROUPS = [
    ['associate', 'Research Associates'],
    ['postdoc', 'Post-Doctoral Fellows'],
    ['grad', 'Graduate Students'],
    ['masters', 'Masters Students'],
    ['visiting', 'Visiting Scientists'],
    ['assistant', 'Research Assistants'],
    ['undergrad', 'Undergraduate Students'],
    ['summer', 'Summer Students'],
    ['admin', 'Administration'],
  ]

  function TeamPreview(props) {
    var entry = props.entry
    // widgetsFor throws if the field is not in this render's field list, which
    // happens while the editor is still loading.
    var hasMembers =
      props.fields &&
      props.fields.some(function (f) {
        return f.get('name') === 'members'
      })
    var rows = hasMembers ? props.widgetsFor('members') : entry.getIn(['data', 'members'])
    var members = rows
      ? rows.toArray().map(function (row) {
          return {
            data: hasMembers ? row.get('data') : row,
            bio: hasMembers ? row.getIn(['widgets', 'description']) : null,
          }
        }).filter(function (m) {
          return m.data
        })
      : []

    var known = {}
    var sections = GROUPS.map(function (g) {
      known[g[0]] = true
      return {
        label: g[1],
        members: members.filter(function (m) {
          return m.data.get('position') === g[0]
        }),
      }
    })
    sections.push({
      label: 'Other Lab Members',
      members: members.filter(function (m) {
        return !known[m.data.get('position')]
      }),
    })

    function card(m, i) {
      var d = m.data
      var email = (d.get('email') || '').trim()
      var hasBio = (d.get('description') || '').trim()
      return h(
        'li',
        { className: 'member', key: i },
        h('div', { className: 'portrait' }, h('img', { src: asset(props, d.get('photo')), alt: d.get('name') || '' })),
        h(
          'div',
          { className: 'member-body' },
          h('h3', null, d.get('name')),
          email && h('span', { className: 'member-email' }, email),
          hasBio && h('div', { className: 'bio-text prose' }, m.bio)
        )
      )
    }

    function row(m, i) {
      var d = m.data
      var email = (d.get('email') || '').trim()
      var hasBio = (d.get('description') || '').trim()
      return h(
        'li',
        { className: 'person', key: i },
        h('h3', null, d.get('name')),
        email ? h('span', { className: 'member-email' }, email) : h('span'),
        hasBio && h('div', { className: 'bio-text prose' }, m.bio)
      )
    }

    return h(
      'div',
      null,
      intro('Lab', field(entry, 'title'), field(entry, 'subtitle')),
      h(
        'div',
        { className: 'page band groups' },
        sections
          .filter(function (s) {
            return s.members.length > 0
          })
          .map(function (s) {
            var pictured = s.members.filter(function (m) {
              return m.data.get('photo')
            })
            var listed = s.members.filter(function (m) {
              return !m.data.get('photo')
            })
            return h(
              'section',
              { className: 'group', key: s.label },
              h('h2', { className: 'tinted-heading' }, s.label),
              pictured.length > 0 && h('ul', { className: 'roster' }, pictured.map(card)),
              listed.length > 0 && h('ul', { className: 'names' }, listed.map(row))
            )
          })
      )
    )
  }

  function ContactPreview(props) {
    var entry = props.entry
    var contact = entry.getIn(['data', 'contact'])
    var address = entry.getIn(['data', 'address'])
    var get = function (map, key) {
      var value = map && map.get(key)
      return typeof value === 'string' ? value.trim() : ''
    }
    var lines = [
      get(address, 'line1'),
      get(address, 'line2'),
      [get(address, 'city'), get(address, 'province')].filter(Boolean).join(', '),
      get(address, 'postalCode'),
    ].filter(Boolean)
    var email = get(contact, 'email')
    var phone = get(contact, 'phone')

    return h(
      'div',
      null,
      intro('Contact', field(entry, 'title'), field(entry, 'subtitle'), { display: true }),
      h(
        'section',
        { className: 'page band details' },
        h(
          'div',
          { className: 'field' },
          h('p', { className: 'meta' }, 'Point of contact'),
          get(contact, 'name') && h('p', { className: 'field-name' }, get(contact, 'name')),
          get(contact, 'position') && h('p', { className: 'field-note' }, get(contact, 'position')),
          email && h('p', null, h('a', { href: 'mailto:' + email }, email)),
          phone && h('p', null, h('a', { href: 'tel:' + phone.replace(/[^+\d]/g, '') }, phone))
        ),
        lines.length > 0 &&
          h(
            'div',
            { className: 'field' },
            h('p', { className: 'meta' }, 'Address'),
            h(
              'address',
              null,
              lines.map(function (line, i) {
                return [i > 0 ? h('br', { key: 'b' + i }) : null, line]
              })
            )
          )
      ),
      field(entry, 'directions') &&
        h(
          'section',
          { className: 'page band' },
          eyebrow('Directions'),
          h('div', { className: 'directions prose' }, props.widgetFor('directions'))
        )
    )
  }

  CMS.registerPreviewTemplate('news', NewsPreview)
  CMS.registerPreviewTemplate('research', ResearchPreview)

  CMS.registerPreviewTemplate('home', HomePreview)
  CMS.registerPreviewTemplate('principal-investigator', PrincipalInvestigatorPreview)
  CMS.registerPreviewTemplate('team', TeamPreview)
  CMS.registerPreviewTemplate('contact', ContactPreview)
  CMS.registerPreviewTemplate('about', contentPage('Lab'))
  CMS.registerPreviewTemplate('alumni', contentPage('Lab'))
  CMS.registerPreviewTemplate('donate', contentPage('Donate'))
  CMS.registerPreviewTemplate('links', contentPage('Links'))
  CMS.registerPreviewTemplate('protocol', contentPage('Research'))
  CMS.registerPreviewTemplate('publications', contentPage('Research', { citations: true }))
  CMS.registerPreviewTemplate('news-page', contentPage('News', { noBody: true }))
  CMS.registerPreviewTemplate('research-topics', contentPage('Research', { noBody: true }))
})()
