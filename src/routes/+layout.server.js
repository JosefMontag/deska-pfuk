export function load({ url }) {
  const origin = url.origin;
  return {
    og: {
      title: 'Vytesáno do kamene | Co vytesat do kamene?',
      description:
        'Navrhni vlastní nápis na žulovou desku na Právnické fakultě UK v Praze, poděl se o krátké sdělení a hlasuj o návrzích ostatních.',
      image: `${origin}/og-image.jpg`,
      url: url.href
    }
  };
}
