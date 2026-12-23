// Delad hjälp: tar bort SEO-blocket (<!-- seo:start --> … <!-- seo:end -->) innan en sidas egna krav prövas.
// Blocket har absoluta adresser i canonical, hreflang och og:image. De laddar inget, men sidtesterna förbjuder
// alla https-länkar. Blocket prövas i stället för sig av tests/seo.test.cjs.
// Direction, Ideas, text and design by MS, editing and generation by AI
module.exports = function utanSeo(html) {
  return html.replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->\n?/, '');
};
