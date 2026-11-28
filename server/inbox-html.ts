export const inboxHtml = `
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'">
  <title>Studio inbox | NasyrTech</title>
  <link rel="icon" href="/favicon.svg">
  <link rel="stylesheet" href="/assistant-inbox/inbox.css">
  <script src="/assistant-inbox/inbox.js" type="module"></script>
</head>
<body>
  <header class="topbar">
    <a class="brand" href="/" aria-label="NasyrTech home">
      <svg viewBox="488 145 560 525" aria-hidden="true"><defs><filter id="brand-ink"><feFlood flood-color="#2447ff"></feFlood><feComposite in2="SourceAlpha" operator="in"></feComposite></filter></defs><image href="/images/nasyrtech-logo-ui.webp" width="1536" height="1024" filter="url(#brand-ink)"></image></svg>
      <svg class="wordmark" viewBox="65 677 1410 265" aria-hidden="true"><image href="/images/nasyrtech-logo-ui.webp" width="1536" height="1024" filter="url(#brand-ink)"></image></svg>
    </a>
    <div class="topbar-right"><span class="private-label"><i></i> PRIVATE STUDIO</span><a href="/" class="back-home">Back to website <span aria-hidden="true">↗</span></a></div>
  </header>
  <main class="workspace">
    <section class="intro" aria-labelledby="title">
      <div><span class="eyebrow">NASYRTECH / ASSISTANT INBOX</span><h1 id="title">Good ideas start<br><span>with a conversation.</span></h1></div>
      <p>Review project enquiries and meeting requests from your studio assistant, all in one place.</p>
    </section>
    <div id="announcement" class="sr-only" role="status" aria-live="polite"></div>
    <section id="inbox" aria-label="Studio inbox" aria-busy="true"><p class="loading">Opening your studio inbox…</p></section>
    <noscript><p>JavaScript is needed to open the private inbox.</p></noscript>
  </main>
  <footer><span>NASYRTECH / STUDIO TOOLS</span><a href="/">Ideas made extraordinary. ↗</a></footer>
</body>
</html>
`;
