/* The flying carpet entrance. It has to start before the rest of the page is ready, so it is plain HTML with
   its own two small scripts (public/site) instead of a React component. React leaves this block alone. */
const html = `<div id="intro" aria-hidden="true"><div id="introsky"><i class="ipf p0"></i><i class="ipf p1"></i><i class="ipf p2"></i><i class="ipf p3"></i><i class="ipf p4"></i><i class="ipf p5"></i></div><img id="introimg" alt="" src="/images/flying-carpet-first-picture.webp"><canvas id="introcv"></canvas><button id="introskip" type="button" tabindex="-1">Skip</button></div>
<script src="/site/carpet-model.js"></script>
<script src="/site/entrance.js"></script>`;

export default function Intro() {
  return <div style={{ display: "contents" }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />;
}
