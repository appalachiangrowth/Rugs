/* The flying carpet entrance. It has to start before the rest of the page is ready, so it is plain HTML with
   its own small script (public/site/entrance.js) instead of a React component. React leaves this block alone. */
const html = `<div id="intro" aria-hidden="true"><div id="introsky"><i class="ipf c0"></i><i class="ipf c1"></i><i class="ipf c2"></i><i class="ipbank"></i></div><img id="introimg" alt="" src="/images/flying-carpet-first-picture.webp"><button id="introskip" type="button" tabindex="-1">Skip</button></div>
<script src="/site/entrance.js"></script>`;

export default function Intro() {
  return <div style={{ display: "contents" }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />;
}
