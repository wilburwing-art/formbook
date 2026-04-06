export interface PotteryTerm {
  term: string;
  category: string;
  description: string;
}

export const POTTERY_TERMS: PotteryTerm[] = [
  // ---- Surface Decoration ---------------------------------------------------
  { term: 'Burnishing', category: 'Surface Decoration', description: 'Polishing leather-hard clay with a smooth stone or spoon to compress and align surface particles, producing a low sheen without glaze.' },
  { term: 'Chattering', category: 'Surface Decoration', description: 'Decorative texture created by intentionally allowing a trimming tool to skip and bounce across the surface of leather-hard clay.' },
  { term: 'Combing', category: 'Surface Decoration', description: 'Dragging a toothed or serrated tool through wet slip or soft clay to produce parallel grooved lines and wave-like textural patterns.' },
  { term: 'Excising', category: 'Surface Decoration', description: 'Removing sections of clay from the surface to create a relief pattern, leaving the design raised above a recessed background.' },
  { term: 'Faceting', category: 'Surface Decoration', description: 'Cutting flat planes into the surface of a rounded form using a knife, wire, or paddle, transforming a smooth profile into an angular surface.' },
  { term: 'Fluting', category: 'Surface Decoration', description: 'Carving or pressing evenly spaced vertical grooves into the clay wall, creating a rhythmic pattern of concave channels.' },
  { term: 'Hakeme', category: 'Surface Decoration', description: 'Applying slip with a coarse brush to create bold, sweeping brushstroke textures. Associated with Korean and Japanese folk pottery.' },
  { term: 'Impressing', category: 'Surface Decoration', description: 'Pressing objects, stamps, or textured materials into soft clay to leave an indented pattern.' },
  { term: 'Incising', category: 'Surface Decoration', description: 'Cutting or carving lines into leather-hard clay using a pointed tool to create sharp, defined linear designs.' },
  { term: 'Kurinuki', category: 'Surface Decoration', description: 'Japanese technique where a form is carved from a single solid block of clay, creating hollowed vessels with expressive carved surfaces.' },
  { term: 'Mishima', category: 'Surface Decoration', description: 'Korean-origin technique of carving a design into leather-hard clay, filling with contrasting slip, then scraping flush to reveal an inlaid pattern.' },
  { term: 'Mocha Diffusion', category: 'Surface Decoration', description: 'Applying acidic colorant to wet alkaline slip, causing organic, tree-like dendritic patterns to spread across the surface.' },
  { term: 'Nerikomi', category: 'Surface Decoration', description: 'Japanese technique of stacking, folding, and slicing colored clay bodies together to create intricate patterns throughout the clay wall.' },
  { term: 'Piercing', category: 'Surface Decoration', description: 'Cutting completely through the clay wall to create openwork patterns, commonly used in lanterns and luminaries.' },
  { term: 'Sgraffito', category: 'Surface Decoration', description: 'Scratching through a layer of colored slip or underglaze to reveal the contrasting clay body beneath.' },
  { term: 'Slip Trailing', category: 'Surface Decoration', description: 'Applying liquid clay through a nozzle or squeeze bottle to create raised decorative lines and patterns on the surface.' },
  { term: 'Sprigging', category: 'Surface Decoration', description: 'Attaching small molded clay relief ornaments to the surface of a vessel using slip as an adhesive.' },
  { term: 'Terra Sigillata', category: 'Surface Decoration', description: 'Ultra-refined slip made by separating the finest clay particles through levigation, creating a subtle satin surface.' },
  { term: 'Tube Lining', category: 'Surface Decoration', description: 'Piping a thin line of slip or thick glaze from a fine nozzle to create raised outlines, often to separate areas of different colored glazes.' },
  { term: 'Wax Resist', category: 'Surface Decoration', description: 'Applying wax to areas of a pot before glazing. The wax repels the liquid, leaving those areas uncoated for contrast.' },

  // ---- Forming Techniques ---------------------------------------------------
  { term: 'Altering', category: 'Forming Techniques', description: 'Modifying a thrown form while still wet or leather-hard by cutting, reshaping, stretching, or compressing.' },
  { term: 'Coiling', category: 'Forming Techniques', description: 'Building forms by rolling clay into long ropes and stacking them in layers, then smoothing or leaving the coil texture visible.' },
  { term: 'Extruding', category: 'Forming Techniques', description: 'Forcing clay through a die using a pug mill or extruder to produce consistent cross-section forms like tubes and handles.' },
  { term: 'Hump Molding', category: 'Forming Techniques', description: 'Draping a clay slab over the exterior of a convex form and trimming to shape for consistent shallow bowls and plates.' },
  { term: 'Jiggering', category: 'Forming Techniques', description: 'Semi-industrial process using a spinning mold and a shaped profile tool to form plates, bowls, or cups with consistent shape.' },
  { term: 'Jollying', category: 'Forming Techniques', description: 'Similar to jiggering but used for hollow forms like cups, where a plaster mold shapes the exterior while a profile tool shapes the interior.' },
  { term: 'Paddling', category: 'Forming Techniques', description: 'Striking the exterior of a clay form with a flat or textured paddle to compress, shape, thin, or texture walls.' },
  { term: 'Pinching', category: 'Forming Techniques', description: 'Forming a pot by pressing and squeezing a ball of clay between thumb and fingers, producing organic, hand-shaped forms.' },
  { term: 'Press Molding', category: 'Forming Techniques', description: 'Pressing soft clay slabs into or over plaster molds to create consistent shapes for tiles, plates, and complex forms.' },
  { term: 'Pulling Handles', category: 'Forming Techniques', description: 'Forming handles by stroking and stretching clay with wet hands, gradually thinning and shaping into an elongated, tapered form.' },
  { term: 'Ram Pressing', category: 'Forming Techniques', description: 'Industrial technique using hydraulic pressure to press clay between two plaster mold halves for complex shapes at high volume.' },
  { term: 'Slab Building', category: 'Forming Techniques', description: 'Constructing forms from flat sheets of clay that are cut, shaped, joined, and assembled, either soft-draped or stiff-joined.' },
  { term: 'Slip Casting', category: 'Forming Techniques', description: 'Pouring liquid clay into plaster molds which absorb water to form a clay shell, producing uniform hollow forms.' },
  { term: 'Slump Molding', category: 'Forming Techniques', description: 'Laying a clay slab into a concave form and allowing gravity to shape it, with the interior taking on the mold\'s shape.' },
  { term: 'Throwing', category: 'Forming Techniques', description: 'Shaping clay on a spinning potter\'s wheel by centering, opening, raising, and forming hollow vessels.' },
  { term: 'Turning / Trimming', category: 'Forming Techniques', description: 'Removing excess clay from a leather-hard thrown form mounted upside-down on the wheel to refine the foot and profile.' },

  // ---- Glaze Effects & Firing -----------------------------------------------
  { term: 'Ash Glaze', category: 'Glaze Effects & Firing', description: 'Glazes using wood ash as a primary flux, producing surfaces from smooth and glassy to rough and dry.' },
  { term: 'Bisque Firing', category: 'Glaze Effects & Firing', description: 'First firing of raw clay, typically to ~1800\u00b0F / 1000\u00b0C, burning out organics and hardening the clay while keeping it porous.' },
  { term: 'Carbon Trapping', category: 'Glaze Effects & Firing', description: 'Capturing carbon from the kiln atmosphere within the glaze layer, creating gray, black, or speckled areas. Common in soda and shino firings.' },
  { term: 'Crawling', category: 'Glaze Effects & Firing', description: 'Glaze pulling away from the clay surface during firing, creating exposed patches and beaded texture. Sometimes intentional.' },
  { term: 'Crystalline Glaze', category: 'Glaze Effects & Firing', description: 'Glazes formulated with zinc oxide and silica that grow visible crystal formations during carefully controlled slow cooling.' },
  { term: 'Flashing', category: 'Glaze Effects & Firing', description: 'Color variations on unglazed clay caused by atmospheric conditions during firing, especially in wood, salt, or soda kilns.' },
  { term: 'Glaze Firing', category: 'Glaze Effects & Firing', description: 'Second or final firing where applied glaze melts, matures, and fuses to the clay body, producing the finished surface.' },
  { term: 'Luster Glaze', category: 'Glaze Effects & Firing', description: 'Metallic overglaze fired in reduction at low temperature, depositing thin films of metal for iridescent reflective effects.' },
  { term: 'Obvara', category: 'Glaze Effects & Firing', description: 'Baltic firing technique where hot bisqued pots are dipped in a fermented flour, sugar, and yeast mixture for mottled patterns.' },
  { term: 'Oxidation Firing', category: 'Glaze Effects & Firing', description: 'Firing with ample oxygen, typically in electric kilns. Metal oxides produce predictable and often brighter colors.' },
  { term: 'Pit Firing', category: 'Glaze Effects & Firing', description: 'Ancient method where pots are placed in a ground pit with combustible materials and sometimes metal salts for smoky surface patterns.' },
  { term: 'Raku', category: 'Glaze Effects & Firing', description: 'Low-fire technique involving removing red-hot pots from the kiln and placing them in combustible material for metallic lusters and crackle.' },
  { term: 'Reduction Firing', category: 'Glaze Effects & Firing', description: 'Kiln atmosphere with insufficient oxygen, causing the flame to pull oxygen from clay and glaze materials, altering colors.' },
  { term: 'Saggar Firing', category: 'Glaze Effects & Firing', description: 'Enclosing pots in a refractory container with combustible materials, salts, and organic matter for localized color effects.' },
  { term: 'Salt Glazing', category: 'Glaze Effects & Firing', description: 'Introducing salt into a kiln at peak temperature. The sodium vaporizes and combines with silica to form a glassy orange-peel texture.' },
  { term: 'Shino Glaze', category: 'Glaze Effects & Firing', description: 'Japanese glaze family known for warm orange and white colors with carbon trapping, often showing crawling textures.' },
  { term: 'Soda Firing', category: 'Glaze Effects & Firing', description: 'Similar to salt firing but using sodium bicarbonate or soda ash, producing softer, more varied surfaces.' },
  { term: 'Tenmoku', category: 'Glaze Effects & Firing', description: 'Iron-saturated glazes producing deep brown-black surfaces that can exhibit oil-spot, hare\'s fur, or other dramatic patterning.' },
  { term: 'Wood Firing', category: 'Glaze Effects & Firing', description: 'Fueling a kiln exclusively with wood over extended firings. Fly ash melts into natural glaze, flame paths create directional markings.' },

  // ---- Surface Finish -------------------------------------------------------
  { term: 'Celadon', category: 'Surface Finish', description: 'Translucent green to blue-green glaze historically associated with Chinese and Korean ceramics, from iron oxide in reduction.' },
  { term: 'Crackle / Crazing', category: 'Surface Finish', description: 'Network of fine cracks in the glaze surface caused by differing thermal expansion rates. Intentional crackle is a prized effect.' },
  { term: 'Dry', category: 'Surface Finish', description: 'Rough, chalky surface with no sheen where the glaze has not fully melted. Can be intentional for aesthetic effect.' },
  { term: 'Fat Glaze', category: 'Surface Finish', description: 'Thick, viscous glaze creating an opulent, flowing surface with pooling in recesses and thinning on edges.' },
  { term: 'Flamb\u00e9', category: 'Surface Finish', description: 'Dramatic streaks of red, purple, and blue, typically from copper in a heavily reduced atmosphere.' },
  { term: 'Gloss', category: 'Surface Finish', description: 'Smooth, highly reflective, glass-like surface finish. The most common glaze surface, from fully melted glaze ingredients.' },
  { term: 'Hare\'s Fur', category: 'Surface Finish', description: 'Fine streaks of contrasting color running down a dark tenmoku glaze surface, caused by iron crystals forming during cooling.' },
  { term: 'Matte', category: 'Surface Finish', description: 'Non-reflective, smooth surface finish achieved through high alumina content or by under-firing a gloss glaze.' },
  { term: 'Oil Spot', category: 'Surface Finish', description: 'Iron oxide bubbles burst on the surface during firing, leaving metallic circular spots. A prized Song dynasty effect.' },
  { term: 'Overglaze / China Paint', category: 'Surface Finish', description: 'Low-fire enamel colors applied on top of a fired glaze and re-fired at a lower temperature for fine detail.' },
  { term: 'Satin', category: 'Surface Finish', description: 'Soft, low-luster finish between matte and gloss that reflects light gently, often feeling silky to the touch.' },
  { term: 'Textured', category: 'Surface Finish', description: 'Any surface with tactile variation from glaze application, clay manipulation, or intentional glaze defects like crawling.' },
  { term: 'Underglaze', category: 'Surface Finish', description: 'Colored decoration applied to bisqueware before the glaze coat, firing under a transparent or translucent glaze layer.' },

  // ---- Clay Bodies & Materials ----------------------------------------------
  { term: 'Ball Clay', category: 'Clay Bodies & Materials', description: 'Fine-grained, highly plastic secondary clay that improves workability. Fires white to light gray.' },
  { term: 'Bone China', category: 'Clay Bodies & Materials', description: 'Porcelain containing bone ash (calcium phosphate) for increased translucency and whiteness.' },
  { term: 'Earthenware', category: 'Clay Bodies & Materials', description: 'Low-fire clay (cone 06 to cone 2) that remains porous after firing. Includes terracotta and majolica bodies.' },
  { term: 'Feldspar', category: 'Clay Bodies & Materials', description: 'Common mineral used as a flux in both clay bodies and glazes, lowering the melting point of silica.' },
  { term: 'Flux', category: 'Clay Bodies & Materials', description: 'Any material that lowers the melting temperature of silica in a glaze or clay body.' },
  { term: 'Grog', category: 'Clay Bodies & Materials', description: 'Pre-fired, crushed clay particles added to reduce shrinkage, improve thermal shock resistance, and add texture.' },
  { term: 'Kaolin', category: 'Clay Bodies & Materials', description: 'The primary clay mineral and purest form of clay. Essential for porcelain bodies and used as a refractory material.' },
  { term: 'Plasticity', category: 'Clay Bodies & Materials', description: 'The quality that allows clay to be shaped without cracking, determined by particle size, water content, and mineral composition.' },
  { term: 'Porcelain', category: 'Clay Bodies & Materials', description: 'High-fire, white, translucent clay body made primarily from kaolin, feldspar, and silica.' },
  { term: 'Silica', category: 'Clay Bodies & Materials', description: 'Silicon dioxide (SiO\u2082), the primary glass-former in ceramics. Forms the structural glass network in fired ceramics.' },
  { term: 'Slip', category: 'Clay Bodies & Materials', description: 'Clay in liquid form, used for decoration, casting, joining pieces, and surface coating.' },
  { term: 'Stoneware', category: 'Clay Bodies & Materials', description: 'Mid to high-fire clay (cone 6 to cone 10) that vitrifies to become dense and waterproof. The workhorse clay for functional pottery.' },
  { term: 'Terracotta', category: 'Clay Bodies & Materials', description: 'Unglazed or low-fired earthenware clay, typically red-orange from iron content.' },
  { term: 'Vitrification', category: 'Clay Bodies & Materials', description: 'Firing clay to the point where it becomes dense, glassy, and non-porous.' },
  { term: 'Wedging', category: 'Clay Bodies & Materials', description: 'Kneading clay to homogenize moisture, remove air pockets, and align particle structure before forming.' },

  // ---- Kiln & Studio Terms --------------------------------------------------
  { term: 'Bat', category: 'Kiln & Studio Terms', description: 'Flat disc attached to the wheel head, providing a removable surface on which to throw.' },
  { term: 'Bone Dry', category: 'Kiln & Studio Terms', description: 'Clay that has lost all mechanical water and feels room temperature. Ready for bisque firing.' },
  { term: 'Cone', category: 'Kiln & Studio Terms', description: 'Pyrometric device calibrated to bend at specific heat-work levels, measuring the combination of temperature and time.' },
  { term: 'Damper', category: 'Kiln & Studio Terms', description: 'Adjustable plate in the kiln flue that controls draft and atmosphere. Opening increases airflow (oxidation); closing restricts it (reduction).' },
  { term: 'Firing Schedule', category: 'Kiln & Studio Terms', description: 'Planned sequence of temperature increases, holds, and cooling rates for a kiln firing.' },
  { term: 'Greenware', category: 'Kiln & Studio Terms', description: 'Unfired clay in its raw, dry state. Extremely fragile and still water-soluble.' },
  { term: 'Kiln Furniture', category: 'Kiln & Studio Terms', description: 'Shelves, posts, stilts, and other refractory supports used inside a kiln to stack and separate ware during firing.' },
  { term: 'Kiln Sitter', category: 'Kiln & Studio Terms', description: 'Mechanical shut-off device using a pyrometric cone to trigger a switch, automatically turning off the kiln.' },
  { term: 'Kiln Wash', category: 'Kiln & Studio Terms', description: 'Refractory coating applied to kiln shelves to prevent glaze drips from bonding pots to the shelf.' },
  { term: 'Leather-Hard', category: 'Kiln & Studio Terms', description: 'Clay that has dried enough to hold its shape firmly but still contains moisture. Ideal for trimming and carving.' },
  { term: 'Pugmill', category: 'Kiln & Studio Terms', description: 'Machine that mixes, de-airs, and extrudes clay into uniform logs, saving significant manual wedging effort.' },
  { term: 'Reclaiming', category: 'Kiln & Studio Terms', description: 'Recycling dried or unused clay scraps by soaking in water, draining, and drying to a workable consistency.' },
  { term: 'Stilts', category: 'Kiln & Studio Terms', description: 'Small refractory supports with pointed tips that hold glazed ware off the kiln shelf during firing.' },
  { term: 'Thermocouple', category: 'Kiln & Studio Terms', description: 'Temperature sensor inserted into the kiln that measures heat by generating a voltage from two different metals.' },
  { term: 'Wad', category: 'Kiln & Studio Terms', description: 'Small balls of refractory material placed between pots and shelves during atmospheric firings to prevent sticking.' },

  // ---- Design & Anatomy -----------------------------------------------------
  { term: 'Belly', category: 'Design & Anatomy', description: 'The widest part of a rounded vessel form. Its placement affects the visual weight and character of the piece.' },
  { term: 'Foot / Foot Ring', category: 'Design & Anatomy', description: 'The base of a pot, often a raised ring created during trimming that elevates the vessel and affects stability.' },
  { term: 'Form Language', category: 'Design & Anatomy', description: 'The visual vocabulary of shapes, proportions, curves, and transitions that define a potter\'s style.' },
  { term: 'Gallery', category: 'Design & Anatomy', description: 'Recessed ledge inside the rim of a vessel, designed to seat a lid securely.' },
  { term: 'Knob / Finial', category: 'Design & Anatomy', description: 'The handle on top of a lid. Can be functional and minimal or highly decorative.' },
  { term: 'Lip / Rim', category: 'Design & Anatomy', description: 'The top edge of a vessel. Can be rounded, squared, flared, collared, or beaded.' },
  { term: 'Lug', category: 'Design & Anatomy', description: 'Small protruding handle or ear attached to the side of a vessel, typically found in pairs.' },
  { term: 'Neck', category: 'Design & Anatomy', description: 'The narrowed section between the shoulder and the lip. Its shape determines pour quality and visual elegance.' },
  { term: 'Shoulder', category: 'Design & Anatomy', description: 'The area where the form begins to narrow above the belly, a key inflection point in the profile.' },
  { term: 'Spout', category: 'Design & Anatomy', description: 'Shaped projection for directing liquid flow when pouring, found on teapots, pitchers, and ewers.' },
  { term: 'Throwlines', category: 'Design & Anatomy', description: 'Horizontal ridges left on a thrown pot from the potter\'s fingers during forming.' },
  { term: 'Wabi-Sabi', category: 'Design & Anatomy', description: 'Japanese aesthetic embracing imperfection, transience, and the beauty of natural aging in pottery.' },
  { term: 'Well', category: 'Design & Anatomy', description: 'The flat or slightly concave center of a plate or platter, determining usable surface area.' },
];

const CATEGORY_ORDER = [
  'Surface Decoration',
  'Forming Techniques',
  'Glaze Effects & Firing',
  'Surface Finish',
  'Clay Bodies & Materials',
  'Kiln & Studio Terms',
  'Design & Anatomy',
];

export const TERMS_BY_CATEGORY: Map<string, PotteryTerm[]> = (() => {
  const map = new Map<string, PotteryTerm[]>();
  for (const cat of CATEGORY_ORDER) {
    map.set(cat, POTTERY_TERMS.filter((t) => t.category === cat));
  }
  return map;
})();

const SEARCH_INDEX = POTTERY_TERMS.map((t) => ({
  ...t,
  searchText: t.term.toLowerCase(),
}));

export function searchTerms(query: string): PotteryTerm[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return SEARCH_INDEX
    .filter((t) => t.searchText.includes(q))
    .map(({ searchText: _, ...rest }) => rest);
}
