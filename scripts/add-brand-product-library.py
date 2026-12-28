from pathlib import Path
from html import escape
import re, json

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://crazedbeauty.com'

# Reuse the site's current shared navigation so the new pages behave like existing pages.
base_html = (ROOT / 'shop' / 'index.html').read_text(encoding='utf-8')
NAV = re.search(r'<nav\b[\s\S]*?</nav>', base_html, re.I).group(0)
NAV = NAV.replace('Search guides, treatments and places', 'Search products, brands, guides and treatments')
# Every page gets the same two permanent entry points under Explore.
for href, label in [('/brands/', 'Beauty brands'), ('/products/', 'Products and product guides')]:
    if href not in NAV:
        NAV = NAV.replace('</div></details></div><details class="language-switcher"', f'<a href="{href}">{label}</a></div></details></div><details class="language-switcher"')

FOOTER = '''<footer><div class="wrap">CRAZED BEAUTY · Beauty, culture, care and consumer information · <a href="/">Home</a> · <a href="/brands/">Brands</a> · <a href="/products/">Products</a> · <a href="/sitemap/">Site map</a></div></footer>'''


def a(url, label, external=False):
    rel = ' rel="noopener" target="_blank"' if external else ''
    return f'<a href="{escape(url, quote=True)}"{rel}>{escape(label)}</a>'

def card(title, url, desc, tag=''):
    pill = f'<p class="small">{escape(tag)}</p>' if tag else ''
    return f'<article class="card">{pill}<h3>{a(url, title)}</h3><p>{desc}</p></article>'

def ul(items):
    return '<ul>' + ''.join(f'<li>{item}</li>' for item in items) + '</ul>'

def section(title, body, ident=None, cls=''):
    attrs = f' id="{escape(ident)}"' if ident else ''
    clsattr = f' class="{escape(cls)}"' if cls else ''
    return f'<section{attrs}{clsattr}><h2>{title}</h2>{body}</section>'

def source_list(items):
    return section('Primary sources and further reading', '<p>Product names, product details and brand history can change. These links point to manufacturer or retailer pages consulted for this guide. Always compare the live page with the exact pack in your hand.</p>' + ul([a(url, label, True) for label, url in items]), 'sources')

def write_page(path, title, description, eyebrow, h1, lede, body, schema=None):
    fullpath = ROOT / path / 'index.html'
    fullpath.parent.mkdir(parents=True, exist_ok=True)
    canonical = f'{SITE}/{path.strip("/")}/'
    schema_block = ''
    if schema:
        schema_block = '<script type="application/ld+json">' + json.dumps(schema, ensure_ascii=False) + '</script>'
    page_schema = {
        '@context': 'https://schema.org', '@type': 'WebPage', 'name': title,
        'description': description, 'url': canonical, 'inLanguage': 'en',
        'dateModified': '2026-12-28'
    }
    breadcrumbs = {
        '@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[
            {'@type':'ListItem','position':1,'name':'Home','item':SITE+'/'},
            {'@type':'ListItem','position':2,'name': 'Beauty brands' if path.startswith('brands') else ('Products' if path.startswith('products') else 'Beauty guides'), 'item': SITE + ('/brands/' if path.startswith('brands') else ('/products/' if path.startswith('products') else '/guides/'))},
            {'@type':'ListItem','position':3,'name':h1,'item':canonical}
        ]
    }
    html = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>{escape(title)}</title><meta name="description" content="{escape(description, quote=True)}"/><link rel="canonical" href="{canonical}"/>
<meta property="og:type" content="article"/><meta property="og:title" content="{escape(title, quote=True)}"/><meta property="og:description" content="{escape(description, quote=True)}"/><meta property="og:url" content="{canonical}"/>
<meta name="twitter:card" content="summary"/><meta name="twitter:title" content="{escape(title, quote=True)}"/><meta name="twitter:description" content="{escape(description, quote=True)}"/>
<script type="application/ld+json">{json.dumps(page_schema, ensure_ascii=False)}</script><script type="application/ld+json">{json.dumps(breadcrumbs, ensure_ascii=False)}</script>{schema_block}
<link rel="stylesheet" href="/site-enhancements.css"/><link rel="alternate" hreflang="en" href="{canonical}"/><link rel="alternate" hreflang="x-default" href="{canonical}"/><script defer src="/site-search.js"></script></head>
<body><a class="skip-link" href="#main-content">Skip to content</a>{NAV}<main id="main-content" class="wrap">
<p class="crumb"><a href="/">Home</a> / <a href="/{'brands' if path.startswith('brands') else ('products' if path.startswith('products') else 'guides')}/">{'Beauty brands' if path.startswith('brands') else ('Products' if path.startswith('products') else 'Beauty guides')}</a> / {escape(h1)}</p>
<header class="hero"><p class="eyebrow">{escape(eyebrow)}</p><h1>{escape(h1)}</h1><p class="lede">{lede}</p></header>
{body}
<p class="small">Editorial information last reviewed 28 December 2026. Product formulas, packaging, availability and manufacturer claims can change by country, product size and production batch. Check the current packaging and official product page before use.</p>
</main>{FOOTER}</body></html>'''
    fullpath.write_text(html, encoding='utf-8')
    return fullpath

# Brand profiles
brands = [
{
 'slug':'loreal-paris','name':"L'Oréal Paris",'category':'Haircare, skincare and makeup',
 'intro':"L'Oréal Paris is a broad consumer beauty brand spanning hair colour and styling, skincare and makeup. This page explains the brand context and links to product-specific guides; it is not a ranking or an endorsement of every product in the range.",
 'background':"L'Oréal Group traces its origins to 1909, when chemist Eugène Schueller founded a company focused on hair dye. The company later adopted the L'Oréal name. That corporate history provides context for the group's hair-science heritage, but individual L'Oréal Paris products have their own formulation histories and should be assessed separately.",
 'focus':"The brand's public range includes hair styling and colour, skincare and colour cosmetics. Elnett is one of the best-known styling families in the UK catalogue. Product variants may be reformulated or presented differently across markets.",
 'links':[('Elnett hairspray family','/brands/elnett/'),('Elnett product guides','/products/elnett-hairspray/'),('Extra Strong Hold','/products/elnett-extra-strong-hold-hairspray/'),('Strong Hold and Shine','/products/elnett-strong-hold-shine-hairspray/')],
 'sources':[('L’Oréal Group: corporate history','https://www.loreal.com/en/culture-and-heritage/l-oreal-history/'),('L’Oréal Paris: Elnett UK range','https://www.loreal-paris.co.uk/hair-style/elnett')]
},
{
 'slug':'elnett','name':'Elnett','category':'Hair styling and hairspray',
 'intro':'Elnett is a L’Oréal Paris hairspray family known in the UK for its gold aerosol can, fine spray and brush-out styling proposition. The range includes multiple hold levels and hair-specific variants, so “Elnett” alone does not identify one formula or one performance claim.',
 'background':'L’Oréal Group’s corporate history records the launch of Elnett hair lacquer in 1957. The brand’s heritage is closely tied to the idea of a styling lacquer that can be brushed out, allowing hair to be restyled without first washing it. Current products use contemporary formulas; a heritage story is not proof that a modern formula is unchanged.',
 'focus':'The UK Elnett family page currently lists Normal Hold, Strong Hold, Extra Strong Hold, Flexible Hold and targeted variants such as products for coloured, dry or damaged, flat or dull hair. Retail and brand pages may use different hold-duration claims for different variants. Treat any number of hours as a claim about that exact formula and its test conditions, not the whole Elnett range.',
 'links':[('Elnett product family','/products/elnett-hairspray/'),('Normal Hold','/products/elnett-normal-hold-hairspray/'),('Strong Hold','/products/elnett-strong-hold-hairspray/'),('Extra Strong Hold','/products/elnett-extra-strong-hold-hairspray/'),('Flexible Hold','/products/elnett-flexible-hold-hairspray/'),('Strong Hold and Shine','/products/elnett-strong-hold-shine-hairspray/'),('Choosing a hairspray','/guides/choose-a-hairspray/'),('Aerosol safety','/guides/aerosol-hairspray-safety/')],
 'sources':[('L’Oréal Paris: Elnett UK product family','https://www.loreal-paris.co.uk/hair-style/elnett'),('L’Oréal Group: corporate history (Elnett launch timeline)','https://www.loreal.com/en/culture-and-heritage/l-oreal-history/'),('L’Oréal Paris: Extra Strong Hold','https://www.loreal-paris.co.uk/elnett/elnett-hairspray-extra-strong-hold')]
},
{
 'slug':'garnier','name':'Garnier','category':'Haircare and skincare',
 'intro':'Garnier is an international haircare and skincare brand whose range includes cleansing, hair colour, haircare and sun-care products. Its catalogue spans different formulas and concerns; the brand name is not a substitute for checking an individual product’s ingredients or instructions.',
 'background':'Garnier’s own heritage page dates its beginnings to 1904, when French hairdresser Alfred Amour Garnier introduced a plant-based hair lotion. The brand later expanded into skincare and a wider consumer beauty portfolio.',
 'focus':'A useful example of product-level detail is Garnier Micellar Cleansing Water. The UK range contains several variants, including sensitive-skin, combination-skin and waterproof-makeup versions. Ingredients and claims differ between variants; do not assume that every bottle is fragrance-free or has the same active ingredients.',
 'links':[('Micellar Cleansing Water for sensitive skin','/products/garnier-micellar-cleansing-water-sensitive/'),('How micellar cleansing works','https://www.garnier.co.uk/our-brands/skin-care/micellar/how-does-it-work'),('Read beauty product labels','/guides/reading-beauty-product-labels/')],
 'sources':[('Garnier UK: About Garnier','https://www.garnier.co.uk/within-garnier/about-garnier'),('Garnier UK: Our heritage','https://www.garnier.co.uk/within-garnier/our-heritage'),('Garnier UK: Micellar Cleansing Water','https://www.garnier.co.uk/our-brands/skin-care/micellar')]
},
{
 'slug':'cerave','name':'CeraVe','category':'Skincare and skin-barrier care',
 'intro':'CeraVe is a skincare brand built around cleanser and moisturiser formats, with ceramides as a central part of its product story. Its products are often discussed in relation to dry skin and barrier care, but product suitability still depends on the full formula and the person using it.',
 'background':'CeraVe says it was developed with dermatologists in 2005. Its UK brand history describes three essential ceramides and MultiVesicular Emulsion (MVE) technology as recurring features of its product approach. The brand launched in the UK in 2018, according to its own history page.',
 'focus':'The Moisturising Cream is a rich cream marketed for dry to very dry skin. The UK product page lists ceramides NP, AP and EOP, glycerin, petrolatum and sodium hyaluronate among its ingredients. Formula and ingredient order may vary; the pack is the reference for the specific product purchased.',
 'links':[('CeraVe Moisturising Cream product guide','/products/cerave-moisturising-cream/'),('Simple skincare routine','/guides/simple-skincare-routine/'),('Understanding cosmetic ingredient lists','/guides/understanding-cosmetic-ingredient-lists/')],
 'sources':[('CeraVe UK: About the brand','https://www.cerave.co.uk/about-cerave'),('CeraVe UK: Moisturising Cream','https://www.cerave.co.uk/skincare/moisturisers/moisturizing-cream')]
},
{
 'slug':'the-ordinary','name':'The Ordinary','category':'Ingredient-led skincare',
 'intro':'The Ordinary is known for presenting skincare through recognisable ingredient names, concentrations and straightforward product formats. This can make comparison easier, but a percentage on the front of a bottle does not by itself tell you whether a product is suitable, necessary or compatible with the rest of a routine.',
 'background':'The brand’s UK catalogue includes water-based serums, moisturisers and other targeted skincare products. Its official pages publish ingredient lists and note that formulas can change over time and by region. This directory records the manufacturer’s descriptions rather than independently testing products.',
 'focus':'Examples include Niacinamide 10% + Zinc 1%, Hyaluronic Acid 2% + B5, and Natural Moisturizing Factors + HA. Each has a different role: a niacinamide-and-zinc serum, a humectant-focused hydration serum, and a moisturiser. They are not interchangeable steps.',
 'links':[('Niacinamide 10% + Zinc 1%','/products/the-ordinary-niacinamide-zinc-serum/'),('Hyaluronic Acid 2% + B5','/products/the-ordinary-hyaluronic-acid-serum/'),('Natural Moisturizing Factors + HA','/products/the-ordinary-natural-moisturizing-factors/'),('Skincare actives and routine planning','/guides/skincare-actives-and-routine-planning/')],
 'sources':[('The Ordinary: Niacinamide 10% + Zinc 1%','https://theordinary.com/en-gb/niacinamide-10-zinc-1-serum-100436.html'),('The Ordinary: Hyaluronic Acid 2% + B5','https://theordinary.com/en-gb/hyaluronic-acid-2-b5-serum-original-formulation-100425.html'),('The Ordinary: Natural Moisturizing Factors + HA','https://theordinary.com/en-gb/natural-moisturizing-factors-ha-moisturizer-100435.html')]
},
{
 'slug':'maybelline','name':'Maybelline New York','category':'Makeup and colour cosmetics',
 'intro':'Maybelline New York is a colour-cosmetics brand with products across complexion, eyes, lips and brows. The official UK brand description presents its identity through New York style and accessible, high-performance makeup. Product details and shade ranges are specific to the individual item and market.',
 'background':'Maybelline’s UK “About us” page describes its New York identity, emphasis on makeup for different looks and skin tones, and its approach to quick, practical makeup. This page uses the brand’s current UK messaging rather than repeating unsourced origin stories.',
 'focus':'Lash Sensational Washable Mascara is one example of a specific product page. The UK manufacturer listing describes a fanning brush with ten layers of bristles and a full-fan lash effect. “Washable” distinguishes it from waterproof formulas, but eye-area hygiene and the product’s own directions still matter.',
 'links':[('Lash Sensational Washable Mascara','/products/maybelline-lash-sensational-mascara/'),('Makeup hygiene and eye safety','/guides/makeup-hygiene-and-eye-safety/'),('Foundation shade matching','/guides/foundation-shade-matching/')],
 'sources':[('Maybelline UK: About us','https://www.maybelline.co.uk/about-us'),('Maybelline UK: Lash Sensational Washable Mascara','https://www.maybelline.co.uk/all-products/eye-makeup/mascara/lash-sensational-washable-mascara')]
},
{
 'slug':'nivea','name':'NIVEA','category':'Skincare, body care and sun care',
 'intro':'NIVEA is a long-established skincare brand whose range now extends beyond its best-known all-purpose cream into face care, body care, deodorants and sun protection. The familiar blue tin is one product within a much broader portfolio.',
 'background':'NIVEA’s official history dates the launch of NIVEA Creme to 1911 and describes the development of Eucerit, an emulsifier that allowed oil and water to form a stable cream. The brand’s name is derived from the Latin word for snow, reflecting the cream’s white appearance.',
 'focus':'The current UK NIVEA Creme product pages describe an all-purpose moisturiser for face, body and hands. The formula includes mineral oil, microcrystalline wax, glycerin and lanolin alcohol, among other ingredients. Fragrance components also appear on the listed ingredient panel, so people with known sensitivities should check the exact pack.',
 'links':[('NIVEA Creme product guide','/products/nivea-creme/'),('Dry or dull skin guide','/guides/dry-or-dull-skin/'),('Reading beauty product labels','/guides/reading-beauty-product-labels/')],
 'sources':[('NIVEA UK: Brand history','https://www.nivea.co.uk/articles/brand/our-story/nivea-history'),('NIVEA UK: Creme 60ml product page','https://www.nivea.co.uk/products/nivea-creme-tin-60ml-40060001801440045.html')]
},
{
 'slug':'dove','name':'Dove','category':'Body cleansing and personal care',
 'intro':'Dove’s beauty and personal-care range includes cleansing bars, body wash, deodorant and other everyday products. The Original Beauty Cream Bar is a recognisable example of the brand’s moisturising-cleansing positioning.',
 'background':'Dove describes its Original Beauty Cream Bar as a cleansing bar made with mild cleansers and a quarter moisturising cream. The company distinguishes its Beauty Bar from conventional soap bars. These are manufacturer descriptions; the precise formula can differ by market and product variant.',
 'focus':'The UK Original Beauty Cream Bar page lists a 90g product and provides an ingredient list and directions. Sensitive, fragrance-free or other variants should be checked individually; do not assume they share the Original bar’s fragrance or ingredient profile.',
 'links':[('Dove Original Beauty Cream Bar','/products/dove-original-beauty-cream-bar/'),('Dove Beauty Cream Bar family','https://www.dove.com/uk/washing-and-bathing/beauty-bar/.sm.html'),('Cosmetic reactions and contact dermatitis','/guides/cosmetic-reactions-and-contact-dermatitis/')],
 'sources':[('Dove UK: Original Beauty Cream Bar','https://www.dove.com/uk/p/dove-original-beauty-cream-soap-bar-90g.sm.html/08720181218224'),('Dove UK: Beauty Cream Bar range','https://www.dove.com/uk/washing-and-bathing/beauty-bar/.sm.html')]
},
{
 'slug':'vaseline','name':'Vaseline','category':'Skin protectants and body care',
 'intro':'Vaseline is a skincare brand best known for petroleum jelly, an occlusive ingredient used to reduce moisture loss from the skin. The range also includes lotions and lip-care products. The familiar brand name should not obscure the difference between pure petroleum jelly and fragranced or blended variants.',
 'background':'The Vaseline brand history dates the branded product to 1870, following Robert Chesebrough’s work on petroleum jelly purification. The current UK Original Protecting Jelly page describes the product as 100% pure petrolatum and lists sizes of 50ml, 100ml and 250ml.',
 'focus':'Original Protecting Jelly is a single-ingredient product listing: petrolatum. It works primarily as an occlusive layer, helping reduce water loss from the skin. Cocoa, aloe and other variants can contain additional ingredients, including fragrance; check the exact product rather than generalising from Original.',
 'links':[('Vaseline Original Protecting Jelly','/products/vaseline-original-protecting-jelly/'),('Vaseline history','https://www.vaseline.com/uk/who-we-are/our-history.html'),('Petroleum jelly ingredient information','https://www.unilever.com/brands/whats-in-our-products/your-ingredient-questions-answered/petroleum-jelly/')],
 'sources':[('Vaseline UK: Original Protecting Jelly','https://www.vaseline.com/uk/p/vaseline-protecting-jelly-original.html/00000042182627'),('Vaseline UK: Brand history','https://www.vaseline.com/uk/who-we-are/our-history.html'),('Vaseline UK: Ingredient information','https://www.vaseline.com/uk/who-we-are/our-ingredients.html')]
},
]

for b in brands:
    links = '<div class="grid">' + ''.join(card(label, url, 'Open the dedicated guide for product details, use notes and source links.') for label,url in b['links']) + '</div>'
    body = section('Brand at a glance', f'<p><strong>Category:</strong> {escape(b["category"])}</p><p>{b["intro"]}</p>')
    body += section('Background and brand context', f'<p>{b["background"]}</p>')
    body += section('What the range is known for', f'<p>{b["focus"]}</p>')
    body += section('Explore products and related guides', links)
    body += section('How to assess a product from this brand', '<p>Read the exact product name, size, intended area, full INCI ingredient list, warnings and instructions. A brand may sell several products with similar names but different ingredients or performance claims. Treat “dermatologically tested”, “clinically proven”, “natural”, “clean”, “hypoallergenic” and similar terms as claims that need context: what was tested, on whom, using which formula and under what conditions?</p><p>Retailer pages can lag behind reformulations. For allergy or sensitivity concerns, compare the packaging of the exact product and ask a pharmacist or healthcare professional for advice when needed.</p>')
    body += source_list(b['sources'])
    write_page(f'brands/{b["slug"]}', f'{b["name"]}: Beauty Brand Guide | Crazed Beauty', f'Independent reference guide to {b["name"]}: brand background, product categories, current UK product links and practical checks for ingredients and claims.', 'Beauty brand profile', b['name'], b['intro'], body, {'@context':'https://schema.org','@type':'Brand','name':b['name'],'url':SITE+f'/brands/{b["slug"]}/'})

# Product pages: each page separates sourced manufacturer details from editorial interpretation.
products = [
{
 'slug':'elnett-hairspray','name':'L’Oréal Paris Elnett Hairspray: Product Family Guide','brand':'Elnett / L’Oréal Paris','type':'Aerosol hairspray','summary':'Elnett is a family of brushable aerosol hairsprays in several hold levels and targeted variants. This guide maps the main UK range and explains how to compare the cans without treating every Elnett formula as identical.',
 'what':'The UK Elnett family page presents the range as a fine-spray hairspray designed to give hold while allowing hair to be brushed out and restyled. The current listing includes Normal Hold, Strong Hold, Extra Strong Hold and Flexible Hold, as well as variants aimed at coloured, dry or damaged, flat or dull hair. Range names and availability can change.',
 'specs':['Product family: aerosol styling spray','Hold options shown on the UK range page: Normal, Strong, Extra Strong and Flexible','Targeted versions may add shine, volume or colour-care positioning','Brand: Elnett, part of L’Oréal Paris'],
 'how':'The UK product pages commonly instruct users to remove the security tab, shake the can where directed, and spray in short bursts from about 30cm away. Follow the directions on the particular can: not every formula or pack format has identical instructions.',
 'ingredients':'A current Elnett Strong Hold product listing shows ingredients including Alcohol Denat., Dimethyl Ether, VA/Crotonates/Vinyl Neodecanoate Copolymer, PEG/PPG-4/12 Dimethicone and Aminomethyl Propanol, with fragrance ingredients also listed. Ingredient lists can change; the can is the authoritative source for the formula in your possession.',
 'cautions':'Aerosol hairspray is flammable and pressurised. Keep it away from heat, sparks and open flames; do not puncture or burn the can; do not expose it to temperatures over 50°C; avoid spraying toward the eyes or deliberately inhaling it; and do not use it in a confined space. Read the complete warning label before use.',
 'compare':'Do not compare only by the words “strong” or “extra strong”. Look at the intended result (flexible movement, structured hold, shine, volume or colour-care positioning), any stated duration and the test footnote, fragrance, ingredients, can size and directions. Claims such as 24-hour or 72-hour hold apply to the exact product and test cited, not automatically to the Elnett range.',
 'links':[('Elnett brand guide','/brands/elnett/'),('Normal Hold','/products/elnett-normal-hold-hairspray/'),('Strong Hold','/products/elnett-strong-hold-hairspray/'),('Extra Strong Hold','/products/elnett-extra-strong-hold-hairspray/'),('Flexible Hold','/products/elnett-flexible-hold-hairspray/'),('Strong Hold and Shine','/products/elnett-strong-hold-shine-hairspray/'),('Choosing a hairspray','/guides/choose-a-hairspray/'),('Aerosol safety','/guides/aerosol-hairspray-safety/')],
 'sources':[('L’Oréal Paris UK: Elnett product family','https://www.loreal-paris.co.uk/hair-style/elnett'),('Boots: Elnett Strong Hold 200ml — directions, warnings and ingredients','https://www.boots.com/loreal-paris-elnett-hairspray-strong-hold-200ml-10084392'),('L’Oréal Group: Elnett history timeline','https://www.loreal.com/en/culture-and-heritage/l-oreal-history/')]
},
{
 'slug':'elnett-normal-hold-hairspray','name':'Elnett Normal Hold Hairspray: Product Guide','brand':'Elnett / L’Oréal Paris','type':'Aerosol hairspray','summary':'A product guide to Elnett Normal Hold: its position within the range, how the manufacturer says to apply it, and what to check on the can before buying or using it.',
 'what':'Normal Hold is the lower-hold everyday option in the Elnett family. The UK product listing describes an undetectable, brushable style finish, with a current retailer listing citing up to 24 hours of hold under instrumental test conditions. Treat that duration as a claim for the listed formula, not a guarantee for every hair type or styling situation.',
 'specs':['Format: aerosol hairspray','Positioning: normal / everyday hold','Manufacturer/retailer directions: short bursts from about 30cm','Current listed sizes can vary by retailer and market'],
 'how':'The product listing directs users to remove the security tab, shake the can and spray in short bursts from about 30cm away. If the nozzle becomes blocked, the listing says to rinse the nozzle under warm water. Follow the label on the exact can.',
 'ingredients':'A current Normal Hold listing shows Alcohol Denat. and Dimethyl Ether, a VA/Crotonates/Vinyl Neodecanoate Copolymer, PEG/PPG-4/12 Dimethicone, Aminomethyl Propanol and fragrance ingredients. The formula list supplied by a retailer may not be identical to a later batch. Check the pack for the exact INCI list.',
 'cautions':'This is a flammable, pressurised aerosol. Keep away from flames and ignition sources, do not puncture or burn, avoid eye contact and inhalation, and do not use in a confined space. Store as directed on the container.',
 'compare':'Normal Hold is worth comparing with Flexible Hold when movement is the priority, and Strong Hold when a style needs more structure. The product title alone does not quantify stiffness or performance; look at the specific hold claim, nozzle, fragrance and your preferred finish.',
 'links':[('Elnett product family','/products/elnett-hairspray/'),('Flexible Hold','/products/elnett-flexible-hold-hairspray/'),('Strong Hold','/products/elnett-strong-hold-hairspray/'),('Choosing a hairspray','/guides/choose-a-hairspray/')],
 'sources':[('L’Oréal Paris UK: Elnett range','https://www.loreal-paris.co.uk/hair-style/elnett'),('Boots: Elnett Normal Hold 400ml','https://www.boots.com/loreal-elnett-normal-strength-hairspray-400ml-10004279/ProductDisplay?catalogId=28501&langId=-1&parent_category_rn=1595097&productId=1285&storeId=11352')]
},
{
 'slug':'elnett-strong-hold-hairspray','name':'Elnett Strong Hold Hairspray: Product Guide','brand':'Elnett / L’Oréal Paris','type':'Aerosol hairspray','summary':'A product-level look at Elnett Strong Hold, including the current listed hold claim, application instructions, ingredient checks and aerosol cautions.',
 'what':'Elnett Strong Hold is positioned for stronger style retention while maintaining a natural-looking finish. A Boots UK listing for the 200ml version describes up to 72 hours of strong hold and says the current formula is enriched with provitamin B5. These are the listed product claims; they do not guarantee the same duration in every climate, hairstyle or hair type.',
 'specs':['Format: aerosol hairspray','Hold: strong','Retailer listing: 200ml version','Brand-listed claims include natural-looking shine and brush-out restyling'],
 'how':'Boots instructs users to remove the security tab and spray in short bursts from about 30cm away. If the nozzle clogs, rinse it under warm water. If product enters the eyes, rinse immediately and thoroughly.',
 'ingredients':'The current Boots ingredient panel lists Alcohol Denat., Dimethyl Ether, VA/Crotonates/Vinyl Neodecanoate Copolymer and PEG/PPG-4/12 Dimethicone among other ingredients, including fragrance components. The page identifies provitamin B5 as panthenol in some Elnett formulas. Check the actual product pack because ingredients can change.',
 'cautions':'The retailer warning states that the container is pressurised, should be protected from sunlight and must not be exposed to temperatures above 50°C. Do not pierce or burn it, including after use. Keep away from flames and ignition sources, avoid inhalation and eyes, and do not use in a confined space.',
 'compare':'Compare this with Normal Hold for a lighter styling result and Extra Strong Hold for more structured styling. The “72h” statement is a manufacturer/retailer claim linked to instrumental testing. Read the current page’s footnote and do not treat it as a promise that hair will remain unchanged for three days.',
 'links':[('Elnett product family','/products/elnett-hairspray/'),('Normal Hold','/products/elnett-normal-hold-hairspray/'),('Extra Strong Hold','/products/elnett-extra-strong-hold-hairspray/'),('Flexible Hold','/products/elnett-flexible-hold-hairspray/'),('Aerosol safety','/guides/aerosol-hairspray-safety/')],
 'sources':[('Boots: Elnett Strong Hold 200ml','https://www.boots.com/loreal-paris-elnett-hairspray-strong-hold-200ml-10084392'),('L’Oréal Paris UK: Elnett range','https://www.loreal-paris.co.uk/hair-style/elnett')]
},
{
 'slug':'elnett-extra-strong-hold-hairspray','name':'Elnett Extra Strong Hold Hairspray: Product Guide','brand':'Elnett / L’Oréal Paris','type':'Aerosol hairspray','summary':'A guide to Elnett Extra Strong Hold, with the current official product description, directions, ingredient transparency and safety notes.',
 'what':'L’Oréal Paris lists Elnett Extra Strong Hold as one of the UK range options. Its official product page describes a fine micro-diffuser spray, a brush-out finish and protection against humidity. The page states up to 24 hours of strong hold for that product page. Its copy also references a UV filter; check the exact product name and current pack because some Elnett pages share similar descriptions.',
 'specs':['Format: aerosol hairspray','Hold: extra strong','Manufacturer page: up to 24-hour hold claim','Style proposition: brushable finish and natural movement'],
 'how':'The official page says to remove the security tab and spray in short bursts from about 30cm away. If the nozzle clogs, rinse it under warm water. Use the instructions printed on the current can if they differ.',
 'ingredients':'The official listing includes Alcohol Denat., Dimethyl Ether, VA/Crotonates/Vinyl Neodecanoate Copolymer, Hydroxycitronellal, PEG/PPG-4/12 Dimethicone and Aminomethyl Propanol, plus fragrance ingredients. The brand warns that ingredient lists are updated regularly; always use the box or can as the current reference.',
 'cautions':'Aerosol safety is important: extremely flammable, pressurised container. Keep away from flames and heat; do not pierce or burn; avoid spraying toward the eyes or inhaling deliberately; and do not use in a confined space. Store and dispose of the can according to label and local waste rules.',
 'compare':'Extra Strong is the higher-hold choice in the range naming, but “stronger” is not necessarily better for every hairstyle. For loose movement consider Flexible or Normal Hold; for an updo or style that needs structure, compare the exact hold description and finish. Avoid layering more product than required.',
 'links':[('Elnett range','/products/elnett-hairspray/'),('Normal Hold','/products/elnett-normal-hold-hairspray/'),('Strong Hold','/products/elnett-strong-hold-hairspray/'),('Flexible Hold','/products/elnett-flexible-hold-hairspray/'),('Choosing a hairspray','/guides/choose-a-hairspray/')],
 'sources':[('L’Oréal Paris UK: Extra Strong Hold','https://www.loreal-paris.co.uk/elnett/elnett-hairspray-extra-strong-hold'),('L’Oréal Paris UK: Elnett range','https://www.loreal-paris.co.uk/hair-style/elnett')]
},
{
 'slug':'elnett-flexible-hold-hairspray','name':'Elnett Flexible Hold Hairspray: Product Guide','brand':'Elnett / L’Oréal Paris','type':'Aerosol hairspray','summary':'A practical guide to Elnett Flexible Hold, including the listed flexible-hold proposition, directions, ingredient checks and safe aerosol handling.',
 'what':'Elnett Flexible Hold is positioned for a style that retains movement. A Boots UK product listing describes up to 72 hours of flexible hold under instrumental test conditions, a formula enriched with provitamin B5, and a brush-out finish. These details are tied to the listed product, not every can in the family.',
 'specs':['Format: aerosol hairspray','Hold: flexible','Retail listing: 400ml version','Positioning: movement, shine and brush-out restyling'],
 'how':'Boots advises users to remove the security tab, shake the can and spray in short bursts from around 30cm. If the nozzle clogs, rinse under warm water. Rinse eyes immediately and thoroughly after accidental contact.',
 'ingredients':'The current product listing shows Alcohol Denat., Dimethyl Ether, VA/Crotonates/Vinyl Neodecanoate Copolymer and PEG/PPG-4/12 Dimethicone, plus panthenol (provitamin B5) and fragrance. Compare the ingredients on the exact can: formula updates can make old online lists inaccurate.',
 'cautions':'The container is pressurised and flammable. Keep away from direct sunlight, hot surfaces, flames and ignition sources; do not expose above the temperature printed on the can; do not pierce or burn; avoid eye contact, inhalation and confined-space use.',
 'compare':'Flexible Hold is a useful comparison point if you want hold without a rigid finish. A strong-hold formula may suit a different hairstyle, weather or styling technique. The name does not tell you whether the product contains fragrance or whether the finish will suit your hair texture; check the ingredient panel and try a small amount in accordance with directions.',
 'links':[('Elnett product family','/products/elnett-hairspray/'),('Normal Hold','/products/elnett-normal-hold-hairspray/'),('Strong Hold','/products/elnett-strong-hold-hairspray/'),('Choosing a hairspray','/guides/choose-a-hairspray/')],
 'sources':[('Boots: Elnett Flexible Hold 400ml','https://www.boots.com/beauty/hair/hair-styling/hair-spray/loreal-hairspray-by-elnett-for-flexible-hold-and-shine-400ml-10340523'),('L’Oréal Paris UK: Elnett range','https://www.loreal-paris.co.uk/hair-style/elnett')]
},
{
 'slug':'elnett-strong-hold-shine-hairspray','name':'Elnett Strong Hold and Shine Hairspray: Product Guide','brand':'Elnett / L’Oréal Paris','type':'Aerosol hairspray','summary':'A guide to the Elnett Strong Hold and Shine variant listed for dull-looking hair, with its stated finish, formula notes and label checks.',
 'what':'L’Oréal Paris lists an Elnett Strong Hold and Shine variant for dull-looking hair. Its UK product page describes a fine spray, natural-looking movement, shine, humidity protection and up to 24 hours of strong hold. The page also refers to a UV filter. These are manufacturer claims for this variant and can be revised.',
 'specs':['Format: aerosol hairspray','Positioning: strong hold and shine','Target concern named on the product page: dull-looking hair','Manufacturer page: up to 24-hour hold claim'],
 'how':'The manufacturer directs users to remove the security tab and spray in short bursts from around 30cm. If the nozzle clogs, rinse under warm water. Follow the current product label.',
 'ingredients':'The current official page lists Alcohol Denat., Dimethyl Ether, VA/Crotonates/Vinyl Neodecanoate Copolymer, PEG/PPG-4/12 Dimethicone, Aminomethyl Propanol and fragrance ingredients. Ingredient lists may be updated; compare the INCI panel on the can before use.',
 'cautions':'As an aerosol, the product is flammable and pressurised. Keep it away from flames and heat, do not puncture or burn it, avoid spraying into eyes or inhaling, and do not use it in a confined space.',
 'compare':'This variant combines a strong-hold description with shine positioning. Compare it with standard Strong Hold if shine is important to you, and with Flexible Hold if you prioritise movement. The wording “for dull hair” does not mean the spray repairs hair damage or changes hair structure.',
 'links':[('Elnett product family','/products/elnett-hairspray/'),('Strong Hold','/products/elnett-strong-hold-hairspray/'),('Flexible Hold','/products/elnett-flexible-hold-hairspray/')],
 'sources':[('L’Oréal Paris UK: Strong Hold and Shine','https://www.loreal-paris.co.uk/elnett/elnett-hairspray-strong-hold-and-shine-for-dull-hair'),('L’Oréal Paris UK: Elnett range','https://www.loreal-paris.co.uk/hair-style/elnett')]
},
{
 'slug':'cerave-moisturising-cream','name':'CeraVe Moisturising Cream: Product Guide','brand':'CeraVe','type':'Moisturiser','summary':'A product guide to CeraVe Moisturising Cream: its intended skin type, the ingredients highlighted on the UK product page, how the formula is positioned and what to check before use.',
 'what':'CeraVe UK describes Moisturising Cream as a rich cream for dry to very dry skin. Its page highlights three essential ceramides, hyaluronic acid and MVE technology, which the brand says provides a continuous release of hydration. The manufacturer describes the texture as rich yet non-greasy. These are brand claims, not a guarantee of individual results.',
 'specs':['Format: rich cream moisturiser','Manufacturer positioning: normal to dry / dry to very dry skin (check exact packaging)','Highlighted ingredients: ceramides NP, AP and EOP; glycerin; sodium hyaluronate','Sizes and packaging vary by retailer'],
 'how':'Use according to the packaging and the UK product page. The cream is intended for topical moisturising; avoid contact with eyes and do not apply to broken or irritated skin unless the pack or an appropriate clinician advises otherwise. If a reaction occurs, stop use.',
 'ingredients':'The current UK page lists water, glycerin, cetearyl alcohol, caprylic/capric triglyceride, petrolatum, ceramides NP/AP/EOP, sodium hyaluronate, cholesterol and other ingredients. This is an example of a multi-ingredient cream, not a single-ingredient ceramide product. Check the current ingredient order on your pot or tube.',
 'cautions':'A product described as suitable for dry skin is not automatically suitable for every person with eczema, allergy or a damaged skin barrier. Consider fragrance and other sensitivities, patch test when appropriate, and seek healthcare advice for persistent or severe symptoms.',
 'compare':'Compare size and price per 100g, tub versus pump packaging, ingredient list, texture and whether the exact product is intended for face, body or both. Do not confuse CeraVe Moisturising Cream with Moisturising Lotion or a facial SPF moisturiser; they are different products.',
 'links':[('CeraVe brand guide','/brands/cerave/'),('Simple skincare routine','/guides/simple-skincare-routine/'),('Dry or dull skin','/guides/dry-or-dull-skin/'),('Ingredient lists','/guides/understanding-cosmetic-ingredient-lists/')],
 'sources':[('CeraVe UK: Moisturising Cream','https://www.cerave.co.uk/skincare/moisturisers/moisturizing-cream'),('CeraVe UK: About CeraVe','https://www.cerave.co.uk/about-cerave')]
},
{
 'slug':'the-ordinary-niacinamide-zinc-serum','name':'The Ordinary Niacinamide 10% + Zinc 1%: Product Guide','brand':'The Ordinary','type':'Water-based serum','summary':'A product guide to The Ordinary Niacinamide 10% + Zinc 1% serum, covering the labelled concentration, official ingredient list, intended concerns and routine considerations.',
 'what':'The Ordinary describes this as a water-based serum containing 10% niacinamide and 1% Zinc PCA. Its UK product page says it targets visible shine, congestion, dullness, dryness and textural irregularities. The product is not a medicine and does not guarantee treatment of acne or a diagnosed skin condition.',
 'specs':['Format: water-based serum','Named actives: niacinamide 10%; Zinc PCA 1%','Sizes listed by the brand: 30ml and 60ml','Brand-listed pH range: 5.00–6.50 (check live page for revisions)'],
 'how':'Follow the official directions for layering and frequency. Introduce new active products gradually, use only as directed, and stop if irritation develops. Avoid adding several new actives at the same time if you need to identify what is causing a reaction.',
 'ingredients':'The current UK ingredient list begins Aqua (Water), Niacinamide, Pentylene Glycol and Zinc PCA, followed by stabilising, texture and preservative ingredients. The Ordinary explicitly notes that formulations can be updated and the website list may differ from the box by date or region. Use the packaging as the final reference.',
 'cautions':'Niacinamide is widely used in cosmetic skincare, but a high percentage does not mean that it suits everyone or works faster. Irritation can occur with any cosmetic product. If you have persistent acne, rosacea, eczema or another diagnosed condition, use product information alongside advice from a qualified healthcare professional.',
 'compare':'Compare this with a lower-concentration niacinamide product, and with a simple moisturiser if your main concern is dryness. A serum is not a replacement for sunscreen. Consider the full routine, not just one ingredient percentage.',
 'links':[('The Ordinary brand guide','/brands/the-ordinary/'),('Hyaluronic Acid 2% + B5','/products/the-ordinary-hyaluronic-acid-serum/'),('Natural Moisturizing Factors + HA','/products/the-ordinary-natural-moisturizing-factors/'),('Actives and routine planning','/guides/skincare-actives-and-routine-planning/')],
 'sources':[('The Ordinary UK: Niacinamide 10% + Zinc 1%','https://theordinary.com/en-gb/niacinamide-10-zinc-1-serum-100436.html')]
},
{
 'slug':'the-ordinary-hyaluronic-acid-serum','name':'The Ordinary Hyaluronic Acid 2% + B5: Product Guide','brand':'The Ordinary','type':'Water-based hydration serum','summary':'An explainer for The Ordinary Hyaluronic Acid 2% + B5 serum, including the original formulation’s stated ingredients, hydration role and how to assess a reformulated version.',
 'what':'The Ordinary describes the original Hyaluronic Acid 2% + B5 as a water-based serum for dehydration and dryness. Its UK page highlights sodium hyaluronate, sodium hyaluronate crosspolymer and panthenol (pro-vitamin B5), and describes a combination of different molecular weights of hyaluronic acid. The brand now also lists a second-generation version with ceramides; these are not the same formula.',
 'specs':['Format: water-based serum','Named ingredients: hyaluronic acid forms and panthenol','Original product size listed: 30ml','Separate newer version: Hyaluronic Acid 2% + B5 with Ceramides'],
 'how':'Use according to the product page and packaging. Layer it within a routine that also includes a moisturiser if needed. Do not assume the original and ceramide versions have identical ingredients or texture; check the exact product title and formula before purchasing.',
 'ingredients':'The original UK ingredient list includes water, sodium hyaluronate, pentylene glycol, propanediol, sodium hyaluronate crosspolymer, panthenol and glycerin, alongside other formula ingredients. The brand says it may update formulas, so the current box takes precedence over screenshots or older ingredient databases.',
 'cautions':'Hyaluronic acid is a humectant ingredient used in cosmetics; the presence of the ingredient does not mean a serum treats a medical skin condition. If irritation occurs, stop use and follow the product label. Avoid applying products to broken skin unless specifically directed by a clinician.',
 'compare':'Compare the original formula with the newer version containing ceramides, and compare both with a moisturiser such as Natural Moisturizing Factors + HA. A hydrating serum and a moisturiser perform different roles in a routine.',
 'links':[('The Ordinary brand guide','/brands/the-ordinary/'),('Niacinamide 10% + Zinc 1%','/products/the-ordinary-niacinamide-zinc-serum/'),('Natural Moisturizing Factors + HA','/products/the-ordinary-natural-moisturizing-factors/')],
 'sources':[('The Ordinary UK: Hyaluronic Acid 2% + B5 original formulation','https://theordinary.com/en-gb/hyaluronic-acid-2-b5-serum-original-formulation-100425.html'),('The Ordinary UK: Hyaluronic Acid 2% + B5 with Ceramides','https://theordinary.com/en-gb/hyaluronic-acid-2-b5-serum-with-ceramides-100637.html')]
},
{
 'slug':'the-ordinary-natural-moisturizing-factors','name':'The Ordinary Natural Moisturizing Factors + HA: Product Guide','brand':'The Ordinary','type':'Moisturiser','summary':'An ingredient-led guide to The Ordinary Natural Moisturizing Factors + HA, a moisturiser designed to support hydration at the skin’s surface.',
 'what':'The Ordinary describes Natural Moisturizing Factors + HA as an original surface hydrator intended to address dryness. Its product page lists a blend of amino acids, fatty acids, sugars, urea, sodium PCA, hyaluronic acid and other components associated with the skin’s natural moisturising factors.',
 'specs':['Format: cream moisturiser','Sizes listed by the brand: 30ml and 100ml','Brand-stated target: dryness','Brand-listed pH range: 6.50–7.00 (check current listing)'],
 'how':'The brand says to apply as needed and use on unbroken skin. Its directions advise rinsing off and stopping use if irritation occurs, and recommend patch testing before use. Follow the instructions on the current packaging.',
 'ingredients':'The UK ingredient list includes glycerin, caprylic/capric triglyceride, sodium hyaluronate, amino acids, glucose, fructose, trehalose, sodium PCA, urea, allantoin and fatty-acid components. The list may be updated; use the product pack for the most current version.',
 'cautions':'A moisturiser may help with everyday dryness, but persistent irritation, cracking, rash or painful skin needs more than product experimentation. Seek appropriate healthcare advice where symptoms are severe or ongoing.',
 'compare':'Compare with a richer cream if you need a heavier texture, or a hydrating serum if you want a separate watery layer. Consider climate, other products, frequency of use and packaging. Do not assume that similarly named Natural Moisturizing Factors formulations are identical.',
 'links':[('The Ordinary brand guide','/brands/the-ordinary/'),('Hyaluronic Acid 2% + B5','/products/the-ordinary-hyaluronic-acid-serum/'),('CeraVe Moisturising Cream','/products/cerave-moisturising-cream/')],
 'sources':[('The Ordinary UK: Natural Moisturizing Factors + HA','https://theordinary.com/en-gb/natural-moisturizing-factors-ha-moisturizer-100435.html')]
},
{
 'slug':'garnier-micellar-cleansing-water-sensitive','name':'Garnier Micellar Cleansing Water for Sensitive Skin: Product Guide','brand':'Garnier','type':'Micellar cleanser / makeup remover','summary':'A product guide to Garnier Micellar Cleansing Water for Sensitive Skin: what the manufacturer says it does, how it is used, and why it matters to check which micellar variant you have.',
 'what':'Garnier UK describes its Sensitive Skin Micellar Cleansing Water as a no-rinse product that cleanses, removes makeup and hydrates. The brand page describes micelles as cleansing agents that capture makeup and impurities. The sensitive-skin listing describes a perfume-free formula and gives specific consumer-test and instrumental-test footnotes for its hydration and cleansing claims.',
 'specs':['Format: liquid micellar cleanser','Use: face, eyes and lips, according to the manufacturer page','Brand instructions: apply to a reusable or cotton pad and wipe gently','Separate Garnier micellar formulas exist for combination skin, waterproof makeup and other concerns'],
 'how':'Garnier instructs users to saturate a reusable or cotton pad and wipe gently over the face, eyes and lips. Its product page says rinsing is not required. Avoid hard rubbing around the eyes and follow the instructions for the exact variant.',
 'ingredients':'The brand describes micellar technology and panthenol in some of its sensitive-skin messaging. The precise INCI list varies by variant and package size. Do not assume the sensitive-skin bottle has the same formula as the waterproof, salicylic-acid or combination-skin versions.',
 'cautions':'“Suitable for sensitive skin” is a product claim, not a guarantee that an individual will never react. If the product stings, causes redness or worsens irritation, stop use and rinse as appropriate. Keep the product away from the inside of the eye and follow any eye-area warnings on the packaging.',
 'compare':'Compare the bottle’s full name, skin-type wording, fragrance statement, size and ingredients. The waterproof-makeup version and salicylic-acid micellar water are distinct products. A large bottle may offer a lower unit price but is not necessarily better if the formula is not what you need.',
 'links':[('Garnier brand guide','/brands/garnier/'),('Makeup hygiene and eye safety','/guides/makeup-hygiene-and-eye-safety/'),('Reading product labels','/guides/reading-beauty-product-labels/')],
 'sources':[('Garnier UK: Sensitive Skin Micellar Cleansing Water','https://www.garnier.co.uk/our-brands/skin-care/micellar/micellar-cleansing-water-sensitive-skin'),('Garnier UK: How micellar water works','https://www.garnier.co.uk/our-brands/skin-care/micellar/how-does-it-work'),('Garnier UK: Micellar range','https://www.garnier.co.uk/our-brands/skin-care/micellar')]
},
{
 'slug':'maybelline-lash-sensational-mascara','name':'Maybelline Lash Sensational Washable Mascara: Product Guide','brand':'Maybelline New York','type':'Washable mascara','summary':'A product guide to Maybelline Lash Sensational Washable Mascara, including the brush design described by the brand, the intended lash effect and sensible eye-area checks.',
 'what':'Maybelline UK describes Lash Sensational Washable Mascara as a full-fan-effect mascara. The product page attributes the effect to a fanning brush with ten layers of bristles and describes separated, supple-looking lashes. The brand has multiple Lash Sensational products, including waterproof, washable, tubing and serum items; check the full name before buying.',
 'specs':['Format: washable mascara','Area: eyelashes','Brush: fanning brush with ten layers of bristles, per brand description','Shade names and product versions may differ by market'],
 'how':'Use the instructions on the product packaging. Avoid sharing eye makeup, do not use a product if its texture, smell or appearance has changed, and avoid applying mascara when you have an eye infection or irritation. Remove it gently rather than pulling at lashes.',
 'ingredients':'The current Maybelline product page provides product information and safety information, but formula and shade-specific ingredient lists can vary. Use the list printed on the tube or its box for the exact shade and version. Do not assume the washable and waterproof versions share an identical formula.',
 'cautions':'Cosmetics used around the eyes need careful hygiene. Stop using the product if it causes irritation. If you develop eye pain, discharge, swelling or persistent symptoms, seek appropriate healthcare advice rather than trying additional makeup products.',
 'compare':'Compare washable and waterproof formulas, brush shape, shade, tube size and removal method. The full-fan effect is a cosmetic appearance claim, not a treatment for eyelash growth. The separate Lash Sensational Boosting Eyelash Serum is a different product and should not be confused with mascara.',
 'links':[('Maybelline brand guide','/brands/maybelline/'),('Makeup hygiene and eye safety','/guides/makeup-hygiene-and-eye-safety/'),('Build a basic makeup kit','/guides/build-a-basic-makeup-kit/')],
 'sources':[('Maybelline UK: Lash Sensational Washable Mascara','https://www.maybelline.co.uk/all-products/eye-makeup/mascara/lash-sensational-washable-mascara'),('Maybelline UK: Lash Sensational collection','https://www.maybelline.co.uk/collections/lash-sensational')]
},
{
 'slug':'nivea-creme','name':'NIVEA Creme: Product Guide','brand':'NIVEA','type':'All-purpose moisturising cream','summary':'A product guide to the classic NIVEA Creme, covering its history, current UK listing, highlighted ingredients and practical label checks.',
 'what':'NIVEA describes Creme as an original all-purpose moisturiser for face, body and hands. The current UK product pages list 60ml and 250ml packs and state intensive nourishment and protective care. The brand’s history traces the cream to 1911 and the development of the Eucerit emulsifier.',
 'specs':['Format: rich cream in a tin or other pack sizes','Common UK sizes listed: 60ml, 75ml, 250ml and larger packs','Manufacturer positioning: all-purpose moisturiser','Fragrance is present in the ingredient list shown on current UK product pages'],
 'how':'NIVEA’s UK product page instructs users to apply to face, body or hands and massage in, then allow the cream to absorb. The product is rich, so some users may prefer it on drier areas or in smaller amounts. Follow the exact package directions.',
 'ingredients':'The current 60ml UK listing includes Aqua, Paraffinum Liquidum, Cera Microcristallina, Glycerin, Lanolin Alcohol, tocopherol and tocopheryl acetate, among other ingredients, including fragrance components. Ingredient lists vary between sizes, markets and updates; check the tin or box.',
 'cautions':'The inclusion of lanolin alcohol and fragrance components is relevant for people who know they react to those ingredients. “For all skin types” on a brand page does not override a personal allergy or prior reaction. Stop use if irritation occurs.',
 'compare':'Compare the exact NIVEA Creme pack with NIVEA Soft, body lotions and facial moisturisers: they have different textures and ingredient profiles. Compare cost by ml, but also consider how much product is needed for the area and whether you prefer a lighter or richer finish.',
 'links':[('NIVEA brand guide','/brands/nivea/'),('Dry or dull skin guide','/guides/dry-or-dull-skin/'),('Ingredient-list guide','/guides/understanding-cosmetic-ingredient-lists/')],
 'sources':[('NIVEA UK: Creme 60ml','https://www.nivea.co.uk/products/nivea-creme-tin-60ml-40060001801440045.html'),('NIVEA UK: Creme history','https://www.nivea.co.uk/articles/brand/our-story/nivea-history')]
},
{
 'slug':'dove-original-beauty-cream-bar','name':'Dove Original Beauty Cream Bar: Product Guide','brand':'Dove','type':'Cleansing bar','summary':'A product guide to the Dove Original Beauty Cream Bar, including its cleansing format, manufacturer positioning, ingredient list and differences between product variants.',
 'what':'Dove describes the Original Beauty Cream Bar as a cleansing bar made with mild cleansers and a quarter moisturising cream. The company says it is a Beauty Bar rather than a conventional soap bar and markets it for daily use on face, body and hands. This description refers to the Original bar, not every Dove cleansing bar.',
 'specs':['Format: solid cleansing bar','Listed UK pack: 90g single bar, with multipacks also available','Brand positioning: mild cleansing and moisturising care','Fragrance is included in the Original bar ingredient list'],
 'how':'Dove’s UK directions say to wet the hands, rub the bar between them to create lather, massage the lather over the body and rinse with warm water. For face use, follow the exact pack instructions and stop if the product irritates your skin.',
 'ingredients':'The UK Original bar ingredient list includes Sodium Lauroyl Isethionate, Stearic Acid, Sodium Stearate, Aqua, Lauric Acid, Cocamidopropyl Betaine, Glycerin, Parfum and fragrance allergens. The list shown on the website can differ from another pack or region; check the box you have.',
 'cautions':'The Original variant is fragranced. People with fragrance sensitivity or a known allergy should review the ingredient panel and consider whether a different product is more appropriate. “Dermatologically tested” is not a guarantee of no reaction for every individual.',
 'compare':'Dove also lists Sensitive Skin, Pink, Shea Butter and other Beauty Bar variants. Compare exact names and full ingredients rather than relying on the Dove name or shared packaging. The 90g Original bar and a multipack may differ in unit price, but not necessarily in the formula.',
 'links':[('Dove brand guide','/brands/dove/'),('Dove Beauty Bar family','https://www.dove.com/uk/washing-and-bathing/beauty-bar/.sm.html'),('Cosmetic reactions and contact dermatitis','/guides/cosmetic-reactions-and-contact-dermatitis/')],
 'sources':[('Dove UK: Original Beauty Cream Bar 90g','https://www.dove.com/uk/p/dove-original-beauty-cream-soap-bar-90g.sm.html/08720181218224'),('Dove UK: Beauty Bar range','https://www.dove.com/uk/washing-and-bathing/beauty-bar/.sm.html')]
},
{
 'slug':'vaseline-original-protecting-jelly','name':'Vaseline Original Protecting Jelly: Product Guide','brand':'Vaseline','type':'Petroleum jelly / occlusive skin protectant','summary':'A product guide to Vaseline Original Protecting Jelly, explaining petrolatum, the current UK sizes, its occlusive role and how the Original formula differs from scented variants.',
 'what':'Vaseline UK describes Original Protecting Jelly as a product made with 100% pure, triple-purified petroleum jelly. The listed UK sizes are 50ml, 100ml and 250ml. It is an occlusive product: it forms a protective layer that helps reduce moisture loss from dry skin.',
 'specs':['Format: semi-solid petroleum jelly','Sizes listed by the UK brand: 50ml, 100ml and 250ml','Ingredient: Petrolatum (Original formula)','Brand history: the product dates to 1870'],
 'how':'The brand says to apply to skin as needed. Use a small amount and spread as a thin layer over the area. Follow the product label for cautions and use limitations. The Original formula is distinct from cocoa, aloe and other scented jelly variants.',
 'ingredients':'The UK Original Protecting Jelly product page describes the formula as 100% pure petroleum jelly; the ingredient is petrolatum. Other Vaseline products, including fragranced jellies and lotions, contain additional ingredients. Check the ingredient declaration on your specific jar.',
 'cautions':'Use only externally and as directed. Do not ingest or place products into the eye. For wounds, burns or persistent skin problems, follow appropriate first-aid and healthcare advice; do not assume a cosmetic product replaces medical assessment. Follow the pack’s cautions for use on damaged skin.',
 'compare':'Compare Original with Cocoa Butter or other jelly variants. The scented versions may include parfum and fragrance allergens, while the Original product page lists petrolatum alone. Compare size and price per 100ml, and do not interpret the brand’s use of “healing” as a claim that the product treats an underlying skin disease.',
 'links':[('Vaseline brand guide','/brands/vaseline/'),('Vaseline history','https://www.vaseline.com/uk/who-we-are/our-history.html'),('Cosmetic ingredient list guide','/guides/understanding-cosmetic-ingredient-lists/')],
 'sources':[('Vaseline UK: Original Protecting Jelly','https://www.vaseline.com/uk/p/vaseline-protecting-jelly-original.html/00000042182627'),('Vaseline UK: Jelly ingredients','https://www.vaseline.com/uk/who-we-are/our-ingredients.html'),('Unilever: Petroleum jelly explained','https://www.unilever.com/brands/whats-in-our-products/your-ingredient-questions-answered/petroleum-jelly/')]
},
]

for p in products:
    links = '<div class="grid">' + ''.join(card(label, url, 'Read the related brand, product or practical guide.') for label,url in p['links']) + '</div>'
    body = section('Product at a glance', f'<p><strong>Brand:</strong> {escape(p["brand"])}</p><p><strong>Category:</strong> {escape(p["type"])}</p><p>{p["summary"]}</p><p>{ul([escape(x) for x in p["specs"]])}</p>')
    body += section('What the product is and what the brand says', f'<p>{p["what"]}</p>')
    body += section('How to use it', f'<p>{p["how"]}</p>')
    body += section('Ingredients and formulation', f'<p>{p["ingredients"]}</p>')
    body += section('Safety and suitability checks', f'<p>{p["cautions"]}</p>')
    body += section('What to compare before buying', f'<p>{p["compare"]}</p>')
    body += section('Related products, brands and guides', links)
    body += source_list(p['sources'])
    product_schema = {'@context':'https://schema.org','@type':'Product','name':p['name'],'brand':{'@type':'Brand','name':p['brand']},'category':p['type'],'description':p['summary'],'url':SITE+f'/products/{p["slug"]}/'}
    write_page(f'products/{p["slug"]}', p['name']+' | Crazed Beauty', p['summary'], 'Product information', p['name'], p['summary'], body, product_schema)

# Editorial guides for the product library.
guides = [
{
 'slug':'choose-a-hairspray','title':'How to Choose a Hairspray: Hold, Finish and Formula','description':'Compare normal, flexible, strong and extra-strong hairsprays, understand finish and fragrance, and read product claims carefully.',
 'lede':'Hairspray is not one product type with one result. Hold level, finish, aerosol format, fragrance and brushability can differ between products—even inside one brand family.',
 'sections':[
 ('Start with the hairstyle, not the label','A loose blow-dry, soft wave, fringe and structured updo do not need the same level of hold. Begin by deciding whether you want movement, a light finish, humidity support, volume or a style that should remain firmly in place. Then compare products with that job in mind.'),
 ('Understand the common hold labels','Normal or light hold generally signals a softer everyday finish; flexible hold usually places emphasis on movement; strong hold is marketed for more secure styling; extra-strong hold is positioned for styles needing more structure. These labels are not a regulated universal scale. A “strong” spray from one brand cannot be assumed to perform exactly like another.'),
 ('Look at finish and brush-out claims','Some products emphasise shine, volume, anti-frizz or a brush-out finish. Elnett, for example, markets a fine spray and the ability to brush the product out. Treat this as a product claim and compare the exact variant. If a can says “for dull hair” or “for coloured hair”, that does not make it a repair treatment or a substitute for colour-care products.'),
 ('Aerosol or pump spray?','Aerosol cans use a pressurised delivery system and can create a fine mist. Pump sprays do not use the same pressurised can format, but their spray pattern and ingredients still matter. Consider where you will use the product, ventilation, fragrance sensitivity and packaging disposal.'),
 ('Compare ingredients and fragrance','Hairspray formulas can include alcohol, propellants, film-forming polymers, conditioning or texture ingredients, and fragrance. Check the INCI list if you are sensitive to fragrance or particular ingredients. A fragrance-free claim should be checked on the exact pack rather than inferred from a range name.'),
 ('Use the directions and do not over-apply','Follow the label distance and spray instructions. Short bursts and an even application are generally preferable to saturating a section of hair. Keep aerosol spray away from the face, eyes, flames and sources of ignition, and use it in a well-ventilated area.'),
 ('A practical comparison example: Elnett','The UK Elnett family includes Normal, Strong, Extra Strong and Flexible Hold, plus targeted variants. The official family page and individual product pages are more useful than an old review because claims, formulas and sizes can change. Our product pages compare the listed versions and link to current manufacturer or retailer pages.'),
 ],
 'links':[('Elnett product family','/products/elnett-hairspray/'),('Normal Hold','/products/elnett-normal-hold-hairspray/'),('Strong Hold','/products/elnett-strong-hold-hairspray/'),('Extra Strong Hold','/products/elnett-extra-strong-hold-hairspray/'),('Flexible Hold','/products/elnett-flexible-hold-hairspray/')],
 'sources':[('L’Oréal Paris UK: Elnett range','https://www.loreal-paris.co.uk/hair-style/elnett'),('Boots: Elnett Strong Hold product directions and safety','https://www.boots.com/loreal-paris-elnett-hairspray-strong-hold-200ml-10084392')]
},
{
 'slug':'aerosol-hairspray-safety','title':'Aerosol Hairspray Safety: Storage, Spraying and Disposal','description':'Practical safety information for using aerosol hairspray, including flammability, storage, ventilation and label warnings.',
 'lede':'Aerosol hairspray is a pressurised product. The styling result matters, but so do the container warnings, room ventilation, ignition sources and safe storage.',
 'sections':[
 ('Keep aerosols away from flames and heat','Aerosol hairsprays can be extremely flammable. Do not spray near an open flame, lit cigarette, hot styling tool or other ignition source. Do not smoke while using the product. Allow hair tools and heated surfaces to cool before storing an aerosol nearby.'),
 ('Do not puncture, crush or burn the can','A pressurised container can rupture if damaged or heated. Never puncture or burn an aerosol can, even when it appears empty. Follow the container’s storage temperature warning; Elnett retailer listings warn against exposure to temperatures above 50°C and direct sunlight.'),
 ('Use in a ventilated space','Avoid deliberate inhalation and avoid spraying in a confined space. Do not spray directly toward the face or eyes. Follow the stated distance and use short bursts as instructed on the exact can.'),
 ('Protect eyes and irritated skin','If product contacts the eyes, follow the label directions; the Elnett Strong Hold retailer page says to rinse immediately and thoroughly. Do not spray onto inflamed skin. Stop use if irritation occurs.'),
 ('Store and dispose of the product responsibly','Store the can safely, away from children, heat and direct sunlight. Do not leave it in a hot car or near radiators. Check the local council or waste-provider rules for aerosol disposal; do not put a pressurised can into a fire or puncture it to empty it.'),
 ('Read the exact warning panel','The examples in this guide refer to current UK Elnett product warnings, but every brand and product may differ. Read the full warning panel on the aerosol you own, including its temperature limit, flammability symbols and first-aid directions.'),
 ],
 'links':[('Elnett product family','/products/elnett-hairspray/'),('Elnett Strong Hold product guide','/products/elnett-strong-hold-hairspray/'),('Beauty product safety and reaction reporting','/guides/beauty-product-safety-and-reactions-reporting/')],
 'sources':[('Boots: Elnett Strong Hold 200ml — hazards and cautions','https://www.boots.com/loreal-paris-elnett-hairspray-strong-hold-200ml-10084392'),('Boots: Elnett Flexible Hold 400ml — hazards and cautions','https://www.boots.com/beauty/hair/hair-styling/hair-spray/loreal-hairspray-by-elnett-for-flexible-hold-and-shine-400ml-10340523')]
},
{
 'slug':'understanding-hairspray-ingredients','title':'Understanding Hairspray Ingredients: Polymers, Propellants and Fragrance','description':'Learn how to read common hairspray ingredient lists and understand the roles of film-formers, solvents, propellants, silicones and fragrance.',
 'lede':'A hairspray ingredient list can look technical. Understanding the broad role of each ingredient group helps you compare formulas—but the full formulation, not one highlighted ingredient, determines how a product behaves.',
 'sections':[
 ('Film-forming polymers','Hairsprays commonly use film-forming ingredients to leave a light coating on hair as the product dries. In some Elnett listings, VA/Crotonates/Vinyl Neodecanoate Copolymer appears in the INCI list. The exact feel, hold and brushability depend on the polymer, its concentration and the rest of the formula.'),
 ('Alcohol and other solvents','Alcohol Denat. appears near the beginning of several Elnett ingredient lists. Solvents help keep components mixed and enable the product to spread and dry. They can also contribute to a quick-drying feel. If you have a sensitivity or are concerned about scalp dryness, use the product only as directed and pay attention to how your scalp responds.'),
 ('Propellants in aerosol cans','Dimethyl Ether appears in some Elnett aerosol ingredient lists. A propellant helps deliver the formula from a pressurised can. This is one reason aerosol warnings matter: the container is pressurised and its contents are flammable.'),
 ('Silicones and conditioning ingredients','PEG/PPG-4/12 Dimethicone appears in the Elnett listings reviewed for this guide. Silicone-derived ingredients can be used in cosmetics for slip, feel or conditioning characteristics. Do not infer a product’s performance or suitability from the name of a single ingredient alone.'),
 ('Fragrance and potential allergens','Several ingredient lists include parfum and named fragrance components such as limonene, linalool, geraniol or coumarin. Fragrance ingredients can matter to people with known sensitivities. “Scent” or “fragrance-free” descriptions should be checked against the full current ingredient list and exact product.'),
 ('Why formulas change','Manufacturers revise formulas, suppliers, packaging and market-specific ingredient lists. Online retailer information can also lag behind a reformulation. Always use the ingredient list on the product pack as the final reference for the formula you have purchased.'),
 ],
 'links':[('Elnett Strong Hold product guide','/products/elnett-strong-hold-hairspray/'),('Elnett Extra Strong product guide','/products/elnett-extra-strong-hold-hairspray/'),('Understanding cosmetic ingredient lists','/guides/understanding-cosmetic-ingredient-lists/'),('Reading beauty product labels','/guides/reading-beauty-product-labels/')],
 'sources':[('Boots: Elnett Strong Hold ingredient list','https://www.boots.com/loreal-paris-elnett-hairspray-strong-hold-200ml-10084392'),('L’Oréal Paris: Elnett Extra Strong Hold ingredient list','https://www.loreal-paris.co.uk/elnett/elnett-hairspray-extra-strong-hold')]
},
{
 'slug':'how-to-compare-beauty-products','title':'How to Compare Beauty Products: Claims, Ingredients, Size and Value','description':'A practical consumer checklist for comparing cosmetics and personal-care products without relying only on trends, star ratings or marketing claims.',
 'lede':'Two products can look similar but differ in size, formula, directions, fragrance, claims and intended use. A consistent checklist makes comparisons more useful than a viral ranking or a single headline ingredient.',
 'sections':[
 ('Start with the exact product name','Write down the complete name, variant, size and country version. “Elnett Hairspray” is a product family, not one formula; the normal, strong, extra-strong and flexible versions make different claims. The same problem appears across skincare and makeup brands.'),
 ('Read the complete ingredient list','Look at the full INCI panel rather than one highlighted ingredient. Ingredient order, fragrance allergens, preservatives and the presence of potential irritants may matter. A formula can be updated, and the current pack can differ from an old retailer listing.'),
 ('Separate a claim from evidence','Words such as “long-lasting”, “hydrating”, “dermatologically tested”, “clinically proven” and “non-comedogenic” need context. Look for the test type, sample size, comparison group, duration and precise outcome. A retailer may repeat a brand claim without providing the underlying study.'),
 ('Compare size and cost fairly','Convert the shelf price to a comparable unit such as price per 100ml, 100g or application. Compare like with like: a refill, travel size, concentrated formula and ready-to-use product may not be equivalent. Promotions can make current prices change quickly.'),
 ('Consider packaging and how you will use it','Aerosol, pump, dropper, jar and tube packaging have different practical considerations. Think about hygiene, dispensing, portability, waste and whether the container protects the formula. For sprays, read flammability and storage warnings.'),
 ('Use reviews as one source, not proof','Reviews can reveal texture, scent and practical usability, but they are not controlled tests. Watch for differences in product size, variant, country and purchase date. A high average rating does not establish that a product is safe or suitable for every person.'),
 ('Check the seller and return terms','Buy from a reputable retailer or the brand’s recognised sales channels. Check that the product is sealed, labelled, within date where a period-after-opening symbol applies, and not suspiciously cheap. Read return policies and never assume a marketplace listing is an authorised seller.'),
 ],
 'links':[('Beauty brands directory','/brands/'),('Product directory','/products/'),('Bogus Beauty: misleading claims and scams','/bogus-beauty/'),('Reading beauty product labels','/guides/reading-beauty-product-labels/'),('Beauty product safety','/guides/beauty-product-safety-and-reactions-reporting/')],
 'sources':[('UK Advertising Standards Authority: beauty and cosmetic claims','https://www.asa.org.uk/'),('The Ordinary: example of a live ingredient list and formula-change note','https://theordinary.com/en-gb/niacinamide-10-zinc-1-serum-100436.html'),('L’Oréal Paris: Elnett range comparison','https://www.loreal-paris.co.uk/hair-style/elnett')]
},
]

for g in guides:
    body=''
    for h,txt in g['sections']:
        body += section(escape(h), f'<p>{txt}</p>')
    links = '<div class="grid">' + ''.join(card(label,url,'Continue exploring this topic.') for label,url in g['links']) + '</div>'
    body += section('Related product and brand pages', links)
    body += source_list(g['sources'])
    write_page(f'guides/{g["slug"]}', g['title']+' | Crazed Beauty', g['description'], 'Practical product guide', g['title'], g['lede'], body)

# Brand A-Z landing page.
brand_cards = ''.join(card(b['name'], f'/brands/{b["slug"]}/', b['intro'], b['category']) for b in brands)
brand_body = section('Browse beauty brands', '<p>Brand guides explain background, product categories and representative products. They are reference pages, not sponsored rankings. A company’s range can include many formulas and price points; assess each item on its own label.</p><div class="grid">'+brand_cards+'</div>')
brand_body += section('How to use this directory', '<p>Start with the brand profile to understand the range, then open the individual product guide for details about format, ingredients, directions, claims and cautions. Manufacturer pages are the main reference for current product descriptions. Retailer listings can provide extra pack and usage information, but may not update at the same time as the brand.</p><p>We do not score brands or claim to have tested every product. The directory is designed to help readers identify what a product is, what its maker says it does, and what should be checked before use.</p>')
brand_body += section('Explore product information', '<p><a class="cta" href="/products/">Browse products and product guides</a> <a class="cta secondary" href="/guides/how-to-compare-beauty-products/">How to compare beauty products</a></p>')
write_page('brands', 'Beauty Brands A–Z: Brand Profiles and Product Guides | Crazed Beauty', 'Explore beauty brand profiles across haircare, skincare, makeup and body care, with links to detailed product guides and ingredient information.', 'Brand directory', 'Beauty Brands A–Z', 'Explore beauty brands across haircare, skincare, makeup and body care. Each profile links to product-specific explainers and current manufacturer information.', brand_body)

# Product A-Z landing page grouped by category.
product_cards = ''.join(card(p['name'], f'/products/{p["slug"]}/', p['summary'], p['brand']+' · '+p['type']) for p in products)
product_body = section('Browse individual product guides', '<p>These product pages explain the name and format, the manufacturer’s stated purpose, current ingredient information where available, directions, cautions and comparison points. We do not present manufacturer claims as independent test results.</p><div class="grid">'+product_cards+'</div>')
product_body += section('Product knowledge and comparison', '<div class="grid">'+''.join(card(g['title'], f'/guides/{g["slug"]}/', g['description']) for g in guides)+'</div>')
product_body += section('How product information is checked', '<p>We prioritise manufacturer product pages for product names, variants and directions, and use retailer listings where they provide ingredient panels, sizes or safety wording that is not present on the brand page. Where a source lists a test claim, the article identifies it as a manufacturer or retailer claim. We do not publish a live price as a stable product fact because pricing and stock change.</p><p>Ingredient lists can change without a product’s front label changing substantially. Always check the current packaging, particularly if you have an allergy, sensitivity or other reason to avoid a specific ingredient.</p>')
write_page('products', 'Beauty Products Directory: Product Guides, Ingredients and Brands | Crazed Beauty', 'A growing directory of beauty product guides covering hair spray, skincare, makeup and body care, with details on ingredients, directions and manufacturer claims.', 'Product directory', 'Beauty Products and Product Guides', 'Explore individual beauty products by brand and category. Start with Elnett hairspray or browse skincare, makeup, cleansing and everyday body-care products.', product_body)

# Add directory links site-wide in the Explore dropdown, and update search hint copy.
updated_navs = 0
for f in ROOT.rglob('*.html'):
    try: text = f.read_text(encoding='utf-8')
    except UnicodeDecodeError: continue
    old = text
    text = text.replace('Search guides, treatments and places', 'Search products, brands, guides and treatments')
    for href,label in [('/brands/','Beauty brands'),('/products/','Products and product guides')]:
        if href not in text:
            # append next to beauty standards or before the closing Explore links div
            anchor = '<a href="/beauty-standards/">Beauty standards</a>'
            if anchor in text:
                text = text.replace(anchor, anchor+f'<a href="{href}">{label}</a>', 1)
            else:
                text = re.sub(r'(</div></details></div><details class="language-switcher")', f'<a href="{href}">{label}</a></div></details></div><details class="language-switcher"', text, count=1)
    if text != old:
        f.write_text(text, encoding='utf-8'); updated_navs += 1

# Add a prominent product-and-brand entry point to the homepage.
home = ROOT/'index.html'
h = home.read_text(encoding='utf-8')
if 'id="beauty-products-and-brands"' not in h:
    block = '''<section id="beauty-products-and-brands"><h2>Beauty products and brands</h2><p>Find out what well-known products contain, what their makers claim, how to use them and how to compare versions. Start with Elnett hairspray or explore skincare, makeup and body-care brands.</p><div class="grid"><article class="card"><h3><a href="/products/">Beauty products directory</a></h3><p>Individual product explainers, ingredients, directions, product variants and safety checks.</p></article><article class="card"><h3><a href="/brands/">Beauty brands A–Z</a></h3><p>Brand histories, product categories and links to detailed product pages.</p></article><article class="card"><h3><a href="/products/elnett-hairspray/">Elnett hairspray guide</a></h3><p>Compare Normal, Strong, Extra Strong and Flexible Hold, with current UK source links.</p></article><article class="card"><h3><a href="/guides/how-to-compare-beauty-products/">How to compare beauty products</a></h3><p>Check ingredients, product claims, pack sizes, value and seller information.</p></article></div></section>'''
    h = h.replace('<section class="notice page-more-detail"', block+'<section class="notice page-more-detail"', 1)
    home.write_text(h, encoding='utf-8')

# Add the directory cards to the guides index.
guides_index = ROOT/'guides'/'index.html'
gi = guides_index.read_text(encoding='utf-8')
if 'choose-a-hairspray' not in gi:
    insert = '''<section id="product-guides"><h2>Beauty products, brands and ingredients</h2><p>Learn how to compare products and understand ingredient lists, product claims and aerosol safety.</p><div class="grid"><article class="card"><h3><a href="/guides/choose-a-hairspray/">How to choose a hairspray</a></h3><p>Compare hold, finish, brushability and formula.</p></article><article class="card"><h3><a href="/guides/aerosol-hairspray-safety/">Aerosol hairspray safety</a></h3><p>Storage, ventilation, flammability and safe handling.</p></article><article class="card"><h3><a href="/guides/understanding-hairspray-ingredients/">Understanding hairspray ingredients</a></h3><p>Film-formers, solvents, propellants and fragrance.</p></article><article class="card"><h3><a href="/guides/how-to-compare-beauty-products/">How to compare beauty products</a></h3><p>Claims, ingredients, size, value and reviews.</p></article><article class="card"><h3><a href="/brands/">Beauty brands A–Z</a></h3><p>Brand profiles and product explainers.</p></article><article class="card"><h3><a href="/products/">Products directory</a></h3><p>Find product pages across hair, skincare, makeup and body care.</p></article></div></section>'''
    gi = gi.replace('</main>', insert+'</main>', 1)
    guides_index.write_text(gi, encoding='utf-8')

# Update the shop landing page with clearer paths into the editorial product library.
shop = ROOT/'shop'/'index.html'
s = shop.read_text(encoding='utf-8')
if '/products/' not in s:
    block = '<section><h2>Product information and brand profiles</h2><p>Looking for details rather than a retailer search? Use the <a href="/products/">beauty products directory</a> for product-by-product explainers, or browse <a href="/brands/">beauty brand profiles</a>. These pages explain manufacturer claims, ingredients, directions and what to compare. They are editorial reference pages, not product testing or endorsements.</p></section>'
    s = s.replace('<section><h2>Choose products carefully</h2>', block+'<section><h2>Choose products carefully</h2>', 1)
    shop.write_text(s, encoding='utf-8')

print(f'Created {len(brands)} brand pages, {len(products)} product pages, {len(guides)} product guides and 2 directories.')
print(f'Updated navigation/search prompt on {updated_navs} existing/new HTML pages.')
