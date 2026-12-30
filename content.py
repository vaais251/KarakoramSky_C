"""Editorial content shared by the journey catalogue, guide and trip planner."""

JOURNEYS = [
 dict(slug="k2-base-camp", name="K2 Base Camp & Concordia", photo="k2", terrain="k2",
      kind="Trekking", region="Baltoro Glacier", season="June – August", level="Challenging",
      intro="Walk the Baltoro Glacier to Concordia, where K2 rises above a meeting of glaciers.",
      story="From the apricot trees of Shigar, follow the road to Askole. Over the next few days, the granite spires of the Trango Towers give way to a world of ice. At Concordia, look up the Godwin-Austen Glacier towards K2. We plan time to acclimatise and to rest between long days on the ice.",
      fit="For fit trekkers with previous multi-day experience who are comfortable camping and walking over uneven glacier debris.",
      route="Skardu / Shigar / Askole / Paiju / Urdukas / Goro II / Concordia / K2 Base Camp / Return via the Baltoro",
      question="Can we visit Broad Peak Base Camp too?", answer="We can build it into the plan if the group has enough time and conditions allow. Tell us before we map out the glacier days."),
 dict(slug="gondogoro-la", name="Gondogoro La Circuit", photo="pass", terrain="k2",
      kind="Trekking", region="Baltoro to Hushe", season="July – August", level="Very challenging",
      intro="Approach K2 from the Baltoro and cross a high pass towards the villages of Hushe.",
      story="After Concordia and K2 Base Camp, turn towards the Vigne Glacier and Ali Camp. The team assesses the pass before a possible sunrise crossing. On a clear morning, the view stretches from Broad Peak to the Gasherbrums before the long descent into the Hushe valley.",
      fit="For experienced high-altitude trekkers with strong fitness. The crossing is steep and exposed. Discuss your experience and the required equipment with us before committing.",
      route="Askole / Baltoro Glacier / Concordia / K2 Base Camp / Ali Camp / Gondogoro La / Hushe",
      question="What if the pass is closed?", answer="Weather, snow, team strength and local advice decide the crossing. We prioritise a safe return via the Baltoro when the pass is unsuitable."),
 dict(slug="broad-peak", name="Broad Peak Base Camp", photo="broad", terrain="k2",
      kind="Trekking", region="Concordia", season="June – August", level="Challenging",
      intro="Follow the glacier past Concordia for a close look at Broad Peak and expedition life.",
      story="Begin in Skardu and travel up the Shigar valley. The trail beyond Askole winds past the Trango Towers towards Masherbrum and Concordia. Follow the ice to Broad Peak Base Camp and spend time among the glaciers below the mountain’s long summit ridge.",
      fit="For experienced trekkers and climbing teams looking for local logistics, expedition camps and a route focused on Broad Peak.",
      route="Skardu / Askole / Paiju / Urdukas / Concordia / Broad Peak Base Camp / Return via Askole",
      question="Can you support a climbing team?", answer="Yes. Share your proposed dates, expedition size, equipment list and base camp needs. We will confirm which services and local arrangements are possible."),
 dict(slug="fairy-meadows", name="Fairy Meadows & Nanga Parbat", photo="fairy", terrain="fairy",
      kind="Scenic", region="Raikot Valley", season="May – October", level="Moderate",
      intro="Sleep among pine trees and wake to the first light on Nanga Parbat.",
      story="The jeep track from Raikot leads to the start of an uphill forest walk. Settle into a mountain cottage, leave an evening free for stargazing and spend a morning on the trail to Beyal Camp. We can extend the walk towards the glacier viewpoint if the group feels ready.",
      fit="For nature lovers, photographers and families comfortable with a sustained uphill walk. Horse support may be possible by prior arrangement.",
      route="Raikot Bridge / Tato / Fairy Meadows / Beyal Camp / Glacier viewpoint / Fairy Meadows",
      question="Do we have to walk to base camp?", answer="No. You can spend the day in the meadow or turn around at Beyal Camp. A longer walk towards base camp depends on fitness, daylight and trail conditions."),
 dict(slug="hunza-rakaposhi", name="Hunza & Rakaposhi", photo="hunza", terrain="hunza",
      kind="Cultural", region="Hunza & Nagar", season="Spring – Autumn", level="Easy to moderate",
      intro="Follow the Karakoram Highway from Rakaposhi to the orchards and forts of Hunza.",
      story="Pause in Nagar to look towards Rakaposhi, then explore Altit and Baltit forts with time for a village walk and local food. Beyond Karimabad the road runs beside the blue water of Attabad Lake and on to the spires of Passu.",
      fit="For first visits, photography trips and private family holidays. Most days can be planned around short walks and comfortable stays.",
      route="Gilgit / Rakaposhi viewpoint / Karimabad / Altit & Baltit / Attabad Lake / Hussaini / Passu",
      question="Can we add Khunjerab Pass?", answer="Ask when planning your dates. We will check road access, opening arrangements and whether the extra driving and altitude suit your group."),
 dict(slug="skardu-deosai", name="Skardu & Deosai", photo="skardu", terrain="skardu",
      kind="Scenic", region="Baltistan", season="May – September", level="Easy to moderate",
      intro="Travel from the cold desert beside the Indus to the lakes and open plains of Deosai.",
      story="Explore Skardu, the dunes of Katpana and the green lanes around Shigar Fort. When the summer road opens, climb past Satpara Lake towards the Deosai plains. Look for wildflowers and watch marmots from a distance on the way to Sheosar Lake.",
      fit="For families, landscape photographers and travellers adding a few quieter days to a trek. Walks are optional and the high plateau requires a measured pace.",
      route="Skardu / Katpana / Shigar / Satpara Lake / Deosai plains / Sheosar Lake / Skardu",
      question="Is Deosai accessible all season?", answer="The road usually opens in summer and depends on snow clearance. If access is limited we can spend more time in Shigar or explore Khaplu instead.")
]
PLACES = [
 ("Skardu & Baltistan","skardu","Explore Shigar Fort, the dunes at Katpana and the Indus valley, or start a longer expedition towards the Baltoro.",5),
 ("Hunza & Nagar","hunza","Walk the lanes between the forts of Karimabad, stop for apricots and follow the highway to Attabad Lake and Passu.",4),
 ("Fairy Meadows","fairy","Climb through pine forest to a meadow facing Nanga Parbat. Stay for sunrise and walk towards Beyal Camp.",3),
 ("Astore & Deosai","deosai","Combine the green valleys of Astore and Rama with a summer crossing of the high plains to Sheosar Lake.",5),
 ("Ghizer & Phander","phander","Take a slower route through Gupis and Phander for riverside villages, lakes and long afternoons by the water.",None),
 ("Karakoram Highway","road","Follow the road through Gilgit and beyond Hunza. Add time in Passu or ask about continuing to Khunjerab Pass.",4)
]
SEASONS = [
 ("Spring","March – May","Blossom in the valleys","Start in the lower valleys for orchard walks in March and April. By May, consider a forest stay at Fairy Meadows. Snow can still close the higher trails.","phander",4),
 ("Summer","June – August","Days on the glacier","The main window for the Baltoro, K2 Base Camp and Broad Peak. For Gondogoro La, focus on July or August. For a gentler pace, ask about the Deosai road.","baltoro",0),
 ("Autumn","September – October","Gold beneath Rakaposhi","September can bring quieter trails. In October, follow the poplars and apricot trees through Hunza, Nagar, Ghizer and Baltistan as the high camps turn cold.","gold",4),
 ("Winter","November – February","Quiet mountain stays","Spend short days exploring accessible villages in Hunza or Skardu. We check road conditions and heating with local hosts and keep the route flexible.","winter",5)
]
FAQ = [
 ("Who plans my journey?","Karakoram Sky is a Pakistan-based tour operator founded by Shahid Hussain. You plan directly with the team arranging your trip in Gilgit-Baltistan."),
 ("Are journeys private or shared?","Our journeys are private and tailor-made by default. We also work with small groups and organisers bringing their own travellers."),
 ("How do I get a price?","Share your month, group size, route and comfort level. We price the transport, accommodation and team for your plan, then confirm the total and inclusions in writing."),
 ("When should I plan a K2 Base Camp trek?","June through August is the usual window. Early September can work in some years. We check local conditions before recommending dates."),
 ("How fit do I need to be?","We can keep Hunza and Skardu walks gentle. Fairy Meadows involves an uphill trail. K2, Broad Peak and Gondogoro La call for strong fitness and previous trekking experience."),
 ("Can you help with permits and visas?","We explain the paperwork for your chosen route and help coordinate local arrangements. You remain responsible for your passport, visa and insurance. Authorities decide approvals."),
 ("Do I need insurance?","Yes. Arrange suitable medical and travel cover yourself. For a trek, confirm that your policy covers the planned altitude, activities, rescue and evacuation."),
 ("Can you plan a women-only or family trip?","Yes. Tell us about privacy, room arrangements, the pace of the group and any activities you would like to include."),
 ("Do you work with international tour operators?","Yes. We support group organisers with itinerary design, local teams, accommodation, transport and trekking logistics in northern Pakistan."),
 ("What happens if the weather changes?","We discuss alternatives with the local team and keep you informed. Weather, road openings, mountain views and pass crossings cannot be guaranteed."),
 ("How do I start?","Use the trip planner or message +92 348 8018973 on WhatsApp with the places you are curious about, your preferred month and group size.")
]
STEPS = [
 ("Share your ideas","Tell us when you can travel, who’s coming and which places caught your eye."),
 ("Shape the route","Review a suggested route with us. Adjust the walks, rest days and stays to suit your group."),
 ("Confirm the details","Receive the itinerary, inclusions, price and payment terms in writing before you book."),
 ("Travel with us","Prepare with our team, then stay in touch on WhatsApp as we look after the journey on the ground.")
]
GUIDE = [
 ("Packing for the valleys and the trail","Start with the nights on your route. A cottage, a hotel and a glacier camp each call for different layers. Bring comfortable, worn-in shoes, sun protection and a waterproof outer layer. Before buying specialist gear, ask for a route-specific list and check which camp equipment the team provides."),
 ("Planning for altitude","Tell us about your previous treks and the highest places you’ve slept. We build in time for acclimatisation and can suggest a lower route. Discuss medical suitability with a qualified clinician before high-altitude travel. Check the maximum altitude and rescue terms on your insurance."),
 ("Visas and route paperwork","Check entry requirements for your passport on Pakistan’s official visa portal before committing to flights. Some trekking areas require separate paperwork. Tell us your intended route early so we can explain what to prepare and what depends on local approval."),
 ("Photographing village life","Ask before photographing people or private spaces and respect a refusal. A quiet morning in a village leaves time for a conversation, a visit to a fort and changing light across the orchards."),
 ("Life on the Baltoro","Beyond Askole the rhythm changes. Early starts leave time to cross uneven ground, stop for a meal and reach camp with daylight to spare. An extra day can mean a slower walk past the granite towers or a chance to wait out poor weather.")
]
