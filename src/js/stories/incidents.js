/* ---------- arrests: what actually happened ----------
   An arrest suspension carries an incident: a seed and a type. Every detail (the place, the hour, the charges, the people
   involved, who said what) is rebuilt from the seed, so the news line, the status line and the story always agree.
   sev: 1 minor, 2 serious, 3 heinous (long bans, exempt list). g: possible ban lengths in games. */
const INC_F='Ashley Brianna Tasha Monique Kayla Destiny Jasmine Lauren Megan Chantel Alexis Brittany Kendra Sofia Danielle Imani Courtney Vanessa Raven Nicole Tiana Erica Amber Gabriela'.split(' ');
const INC_CLUB='Velvet Room,Onyx,The Gold Room,Club Eleven,LIV,Sapphire Lounge,Prism,The Vault,Ember,Noir,Rooftop 42,Mirage,The Parlour,Halo,Trap House Lounge,Stadium Club,Bliss,The Penthouse,Icon,Platinum Lounge'.split(',');
const INC_CAR='Lamborghini Urus,Rolls-Royce Cullinan,Mercedes G-Wagon,Dodge Charger Hellcat,Porsche 911 Turbo,Range Rover,Cadillac Escalade,McLaren 720S,BMW M5,Corvette Z06,Ferrari F8,Bentley Bentayga'.split(',');
const INC_RANK=['Sgt.','Lt.','Capt.','Officer','Detective','Deputy Chief'];
const INC_CITY=['Miami','Las Vegas','Atlanta','Houston','Scottsdale','Los Angeles','Dallas','New Orleans','Charlotte','Orlando','Nashville','Phoenix'];
const INC={
  dui:{sev:1,g:[2,3],w:10,why:'a DUI arrest',
    h:V=>[`${V.N} arrested for DUI after ${V.hr} traffic stop`,`${V.L} busted for drunk driving in ${V.city}`,`Police: ${V.N} blew a ${V.bac}, more than twice the legal limit`],
    b:V=>[`Police pulled over ${possN(V.N)} ${V.car} at ${V.hr} on ${V.day} after it drifted across three lanes of ${V.road}. Officers said his eyes were bloodshot, his speech was slurred, and the cabin smelled strongly of tequila.`,
      V.P2([`He failed the walk-and-turn test twice and nearly fell into traffic during the one-leg stand, according to the arrest report. A breath test came back at ${V.bac}.`,`He refused a field sobriety test and told the arresting officer, "Do you know who I am?" twice before being placed in cuffs. A later blood draw measured ${V.bac}.`,`Body camera footage shows him laughing through the sobriety test and asking an officer for a selfie. His blood alcohol content was ${V.bac}.`]),
      `He was booked into the ${V.county} County jail and released on a $${V.bail} bond about six hours later.`],
    q:{pol:[`Mr. %L% was given every opportunity to call a ride. He chose to drive.`,`Our officers saw a vehicle swerving at a dangerous speed and made a lawful stop. The rest is in the report.`],
       atty:[`My client cooperated fully. We look forward to reviewing the breath test calibration records.`,`This is a misdemeanor case and we intend to treat it like one.`],
       ply:[`I made a selfish decision. I could've hurt somebody. I'm thankful I didn't.`,`I had a ride. I didn't use it. That's on me.`]}},
  dui_crash:{sev:2,g:[6,8,10],w:6,why:'a DUI crash that injured two people',
    h:V=>[`${V.N} charged after drunken crash leaves two hospitalized`,`Police: ${V.L} was going ${V.mph} with a ${V.bac} BAC when he crashed`,`${V.L} faces felony DUI charges after wreck in ${V.city}`],
    b:V=>[`Police say ${possN(V.N)} ${V.car} was traveling at ${V.mph} mph in a 45 zone when it ran a red light at ${V.hr} and slammed into the driver's side of a Honda Civic. The driver, ${V.vic}, ${V.vage}, was pinned in the wreckage for nearly forty minutes before firefighters cut her out.`,
      `${V.vicF} suffered a fractured pelvis, three broken ribs and a collapsed lung. Her passenger, a coworker, needed surgery to repair a shattered wrist.`,
      `Officers found an open bottle of Hennessy in the footwell and a second, empty, under the passenger seat. ${possN(V.L)} blood alcohol content measured ${V.bac} three hours after the crash.`,
      `He was charged with two counts of DUI causing serious bodily injury, a felony that carries up to ten years.`],
    q:{pol:[`This was entirely preventable. Two people are lucky to be alive.`,`When our officers arrived, the defendant was standing next to his vehicle filming the scene on his phone.`],
       vic:[`I don't remember the crash. I remember waking up and not being able to feel my legs. He never once asked if I was okay.`,`He gets to play football again. I'm learning how to walk again.`],
       vatty:[`Our client's life has been permanently altered. We will be filing a civil suit this week.`],
       atty:[`My client is devastated for the people who were hurt. He will not comment on the facts while the case is pending.`],
       ply:[`I think about her every day. I'd trade every game I ever play to undo that night.`]}},
  speed:{sev:1,g:[2,3],w:7,why:'a reckless driving arrest at triple-digit speed',
    h:V=>[`${V.N} clocked at ${V.mph2} mph, arrested for reckless driving`,`Troopers: ${V.L} hit ${V.mph2} on ${V.road}`,`${V.L} arrested after ${V.mph2}-mph run through ${V.city}`],
    b:V=>[`State troopers clocked ${possN(V.N)} ${V.car} at ${V.mph2} mph on ${V.road} at ${V.hr}, weaving between tractor-trailers with its headlights off.`,
      V.P2([`When he finally pulled over two miles later, he told the trooper he was "trying to see what it could do."`,`A passenger in the car was livestreaming the drive. The video, since deleted, showed the speedometer climbing past 150 as ${V.L} laughed.`,`Troopers found two loaded rifles in the trunk, legally owned, and a bag of edibles in the console, which was not.`]),
      `He was charged with reckless driving and released without bond.`],
    q:{pol:[`At that speed you are not driving. You are a missile.`,`We have pulled people out of cars at a hundred and forty. It never ends well.`],
       atty:[`This is a traffic matter, and it will be handled as one.`],ply:[`It was stupid. I've got kids. I'm done with that.`]}},
  bouncer:{sev:2,g:[4,6],w:8,why:'an assault arrest after a nightclub fight',
    h:V=>[`${V.N} charged with assault after beating ${V.club} bouncer`,`Video shows ${V.L} punching a bouncer repeatedly outside ${V.club}`,`${V.L} arrested after nightclub brawl leaves bouncer with fractured skull`],
    b:V=>[`The fight started around ${V.hr} when a bouncer at ${V.club} refused to let ${possN(V.N)} group back into the VIP section after a dispute over a $${V.tab} bar tab.`,
      `Security footage shows ${V.L} landing a right hand that dropped the bouncer, ${V.man}, then striking him at least four more times while he lay on the pavement. Witnesses said ${V.L} stomped on his head before two teammates pulled him away.`,
      `${V.manL} was taken to the hospital with an orbital fracture, a broken jaw that has since been wired shut, and a hairline skull fracture. He needed 22 stitches above his left eye.`,
      `${V.L} was charged with aggravated assault and posted bail the same afternoon.`],
    q:{pol:[`The victim was unconscious when officers arrived. Several witnesses identified the suspect by name.`],
       vic:[`I was doing my job. He kept hitting me after I was out. My daughter saw my face in the hospital and wouldn't come near me.`],
       atty:[`My client was surrounded and acted to protect himself. The video does not show what happened beforehand.`],
       ply:[`I lost my temper and somebody got hurt bad. I'm going to make it right with him.`]}},
  vip_gun:{sev:3,g:[10,12],w:4,why:'a weapons arrest after a gun went off inside a nightclub',
    h:V=>[`Gun fired in ${V.club} VIP section; ${V.N} charged`,`Woman shot in the thigh after ${possN(V.L)} gun goes off in nightclub`,`${V.L} arrested after shooting at ${V.city} club`],
    b:V=>[`Police say a handgun belonging to ${V.N} discharged inside the VIP section of ${V.club} at ${V.hr}, sending about 400 people stampeding for the exits.`,
      `The bullet passed through a booth cushion and struck ${V.vic}, ${V.vage}, in the upper thigh. She lost a significant amount of blood and underwent emergency surgery to repair her femoral artery.`,
      `Witnesses told police ${V.L} had been showing the gun to friends and spinning it on his finger in the minutes before it fired. He left the club before officers arrived and handed the weapon to a member of his entourage, who tossed it into a storm drain.`,
      `He turned himself in two days later and was charged with reckless discharge of a firearm, carrying a concealed weapon in a licensed establishment, and evidence tampering.`],
    q:{pol:[`He left a woman bleeding on the floor of a nightclub and walked out the back door. Let that sink in.`,`We recovered the weapon from the storm drain with the help of divers. It was fully loaded except for the one round.`],
       vic:[`I was there for my friend's birthday. I didn't even know who he was. Now I have a scar the length of my hand and I can't sleep with the lights off.`],
       vatty:[`He fled the scene while our client was bleeding out. That tells you everything about his character.`],
       atty:[`It was an accident. My client feels terrible and has offered to pay all of her medical bills.`],
       team:[`We have placed %N% on the exempt list while this matter is investigated.`]}},
  tsa:{sev:1,g:[2,3],w:5,why:'an arrest for carrying a loaded gun into an airport',
    h:V=>[`${V.N} arrested after loaded gun found in carry-on`,`TSA finds loaded pistol in ${possN(V.L)} backpack at ${V.city} airport`,`${V.L} stopped at airport security with loaded 9mm`],
    b:V=>[`TSA agents at ${possN(V.city)} airport found a loaded 9mm handgun with a round in the chamber in ${possN(V.N)} backpack as he went through security for a flight to ${V.city2}.`,
      `He told agents he had forgotten it was in there. The magazine held fifteen hollow-point rounds.`,
      `He was arrested on a weapons charge, missed his flight, and was released that evening.`],
    q:{pol:[`We find guns in bags every week. This one had a round chambered, which is what concerns us.`],atty:[`An honest mistake by a lawful gun owner. Nothing more.`],ply:[`I forgot it was in the bag. I know how that sounds.`]}},
  dv:{sev:3,g:[10,12,15],w:7,why:'a domestic violence arrest',
    h:V=>[`${V.N} arrested on domestic violence charges`,`Police: ${possN(V.L)} girlfriend had bruises on her neck consistent with strangulation`,`${V.L} charged with felony domestic battery after 911 call`],
    b:V=>[`Officers were called to ${possN(V.N)} ${V.city} home at ${V.hr} after a neighbor reported hearing a woman screaming for help. They found his girlfriend, ${V.vic}, ${V.vage}, hiding in a bathroom with the door locked and a towel pressed to her bleeding lip.`,
      V.P2([`According to the police report, she told officers ${V.L} had thrown her into a glass coffee table, dragged her down the hallway by her hair, and choked her until she nearly lost consciousness. Photographs show red marks wrapping around both sides of her neck and a deep gash on her forearm.`,`She told police ${V.L} accused her of going through his phone, then slammed her head against the kitchen counter and pinned her to the floor with his knee on her chest. She had a swollen eye, a split lip and bruising along her ribs.`,`The report says ${V.L} punched her in the face twice, ripped a chunk of hair from her scalp, and smashed her phone when she tried to call 911. Officers noted blood on the bedroom wall and a broken door frame.`]),
      `${V.L} was arrested at the scene and charged with domestic battery by strangulation, a felony. A judge issued a protective order barring him from contacting her.`,
      V.P2([`Two weeks later, she asked prosecutors to drop the charges. Prosecutors have said they intend to proceed.`,`She has since moved out of state. Her attorney says she is in counseling.`,`A second woman, an ex-girlfriend, has since come forward to say ${V.L} attacked her in ${G.year-3}.`])],
    q:{pol:[`When officers arrived, the victim was terrified. She asked them not to leave her alone with him.`,`The injuries were consistent with what she described. We took photographs of everything.`],
       vic:[`I stayed quiet for two years because I thought nobody would believe me over him. The photos speak for themselves.`,`I loved him. I don't anymore. I just want to feel safe in my own home.`],
       vatty:[`Our client was strangled. Strangulation is the single greatest predictor that a domestic abuser will eventually kill. She is lucky to be alive.`],
       atty:[`My client denies the allegations and looks forward to his day in court.`,`There are two sides to every story. We ask that people not rush to judgment.`],
       team:[`We have been made aware of the allegations against %N%. He has been placed on the commissioner's exempt list. We condemn domestic violence in every form.`]}},
  dv_video:{sev:3,g:[12,15],w:3,why:'a domestic violence arrest captured on hotel video',
    h:V=>[`Hotel video shows ${V.N} dragging unconscious woman from elevator`,`${V.L} suspended after disturbing hotel surveillance footage surfaces`,`"I can't unsee it": ${V.L} video stuns league`],
    b:V=>[`Surveillance video from a ${V.city} hotel, obtained by local media, shows ${V.N} striking his fiancée, ${V.vic}, in the face inside an elevator, knocking her into the handrail. She falls to the floor and does not move.`,
      `When the doors open, ${V.L} drags her limp body halfway into the hallway by her ankles, then stands over her while she lies face-down. A hotel employee rushes over; ${V.L} waves him away.`,
      `She was treated for a concussion and a fractured cheekbone. ${V.L} was arrested that night on aggravated assault charges.`,
      `The league initially handed down a two-game ban. After the video went public, it reopened the case.`],
    q:{pol:[`The video speaks for itself.`],
       vic:[`Please stop sending me the video. I live it every day.`],
       atty:[`My client has completed an intervention program and the couple is working through this privately.`],
       team:[`What we saw on that video is indefensible. %N% will not be with the team for the foreseeable future.`],
       lg:[`We got this wrong the first time. We will not get it wrong again.`]}},
  uber:{sev:2,g:[4,6],w:6,why:'an assault arrest for attacking a rideshare driver',
    h:V=>[`${V.N} charged with assaulting Uber driver over route`,`Rideshare driver says ${V.L} beat him for taking the long way`,`Dashcam captures ${V.L} attacking driver`],
    b:V=>[`The driver, ${V.man}, ${V.mage}, picked up ${V.N} outside ${V.club} at ${V.hr}. Dashcam footage shows ${V.L}, visibly drunk, accusing him of "running up the fare" and then reaching between the seats to grab him by the throat.`,
      `When the driver pulled over, ${V.L} dragged him out of the car and punched him repeatedly, then kicked him in the ribs while he curled up on the shoulder of the road. He also smashed the car's windshield with his fist.`,
      `${V.manL} suffered two cracked ribs, a broken nose and a concussion. He has not driven since.`],
    q:{pol:[`The driver did nothing wrong. He followed his GPS.`],vic:[`I drive at night to put my kids through school. I followed the app. He beat me like I was nothing.`],
       atty:[`My client is cooperating and has reached out to compensate the driver.`],ply:[`There's no excuse. That man was just working.`]}},
  roadrage:{sev:2,g:[4,6],w:6,why:'an arrest for pointing a gun at another driver',
    h:V=>[`${V.N} accused of pulling gun on driver in road-rage incident`,`Police: ${V.L} chased motorist, aimed pistol at her`,`${V.L} charged with aggravated assault with a deadly weapon`],
    b:V=>[`A woman told police that ${V.N} tailgated her for nearly three miles on ${V.road}, flashing his brights and honking, after she merged in front of him.`,
      `When they stopped at a light, she said, he pulled alongside, rolled down his window and pointed a black handgun at her face, screaming that he would "put one in her head." Her seven-year-old son was in the back seat.`,
      `She wrote down his license plate. Officers found a loaded Glock in his glove box when they arrested him at his home two hours later.`],
    q:{pol:[`She was shaking when she called us. Her son was in the car.`],vic:[`My son still asks if the man with the gun is going to find us.`],
       atty:[`My client never pointed a weapon at anyone. This is a case of mistaken perception in a tense moment.`]}},
  trafficking:{sev:3,g:[10,12],w:4,why:'a felony drug trafficking arrest',
    h:V=>[`${V.N} arrested with ${V.lbs} pounds of marijuana, cocaine in SUV`,`Police: ${possN(V.L)} rental held enough cocaine to charge trafficking`,`${V.L} faces federal drug trafficking charges`],
    b:V=>[`A routine stop for an expired tag on ${V.road} turned into a felony arrest when a K-9 unit alerted on ${possN(V.N)} rented Suburban. Inside, officers found ${V.lbs} pounds of vacuum-sealed marijuana, ${V.gr} grams of cocaine split into baggies, a digital scale and $${V.cash} in cash rubber-banded in a shoebox.`,
      `A second man in the car, identified as a childhood friend, told detectives the drugs belonged to ${V.L} and that they were headed to a "stash house" in ${V.city2}.`,
      `${V.L} was charged with trafficking cocaine and possession with intent to distribute. Federal prosecutors have since taken over the case.`],
    q:{pol:[`This was not personal use. This was a business.`],atty:[`My client had no knowledge of what was in the vehicle. He borrowed it.`],team:[`We are aware of the arrest and are gathering information.`]}},
  coke:{sev:1,g:[2,3,4],w:6,why:'a drug possession arrest',
    h:V=>[`${V.N} arrested for cocaine possession`,`Police find cocaine, pills in ${possN(V.L)} car`,`${V.L} charged after drugs found during traffic stop`],
    b:V=>[`Officers stopped ${possN(V.N)} ${V.car} for running a stop sign at ${V.hr} and noticed white powder on the center console. A search turned up ${V.gr2} grams of cocaine, a rolled-up $100 bill and a bottle of oxycodone pills prescribed to someone else.`,
      `He was charged with felony possession and released on bond.`],
    q:{pol:[`The powder was in plain view.`],atty:[`We will be challenging the legality of the search.`],ply:[`I've been struggling with some things I didn't tell anybody about. I'm getting help now.`]}},
  dogs:{sev:3,g:[12,15],w:2,why:'an arrest on felony dogfighting and animal cruelty charges',
    h:V=>[`${V.N} charged in dogfighting ring; 54 dogs seized`,`Investigators find dog graves, blood-stained pit on ${possN(V.L)} property`,`${V.L} indicted on federal dogfighting charges`],
    b:V=>[`Federal agents executing a search warrant at a rural property owned by ${V.N} outside ${V.city} seized 54 pit bulls, many chained to buried car axles and covered in scars, open wounds and missing patches of skin.`,
      `Investigators found a carpeted fighting pit stained with blood, a "rape stand" used for breeding, treadmills modified for dogs, and syringes of steroids. Behind a shed, they uncovered the remains of at least eight dogs.`,
      `According to the indictment, dogs that lost fights or performed poorly in "testing" were executed by hanging, drowning or electrocution. Two cooperating witnesses told investigators ${V.L} participated personally.`,
      `He was charged with conspiracy to sponsor animal fighting and animal cruelty.`],
    q:{pol:[`I've been doing this twenty-two years. I've never seen anything like what was behind that shed.`,`Some of these dogs had been fighting for years. Their faces were nothing but scar tissue.`],
       ptitle:'Federal investigator',vic:[`Every one of those dogs had a name once. We're giving them new ones.`],vname:V=>V.nm(),vtitle:'Director, county animal rescue',
       atty:[`My client did not live at the property and had no knowledge of what took place there.`],
       team:[`The allegations are horrific. %N% has been suspended by the team indefinitely, pending the league's decision.`]}},
  dogkick:{sev:2,g:[4,6],w:3,why:'an animal cruelty arrest',
    h:V=>[`${V.N} charged with animal cruelty after video shows him kicking dog`,`Neighbor's camera catches ${V.L} throwing puppy`,`${V.L} arrested on animal cruelty charge`],
    b:V=>[`A neighbor's doorbell camera captured ${V.N} kicking his girlfriend's French bulldog across a driveway, then picking the dog up by its neck and hurling it into a hedge.`,
      `The dog suffered a broken leg and internal bleeding and spent four days at an emergency animal hospital. The video has been viewed more than 30 million times.`,
      `He was charged with felony animal cruelty.`],
    q:{pol:[`The dog weighed nineteen pounds.`],atty:[`The video lacks context. My client loves animals.`],ply:[`I was angry about something else and I took it out on an animal. It's disgusting. I'm disgusted with myself.`]}},
  heist:{sev:1,g:[2,3],w:3,why:'a shoplifting and theft arrest',
    h:V=>[`${V.N} arrested for stealing $${V.watch} watch from luxury store`,`Police: ${V.L} walked out of Neiman Marcus wearing stolen jewelry`,`${V.L} charged with grand theft`],
    b:V=>[`Store security footage shows ${V.N} trying on a Rolex and a diamond bracelet at a ${V.city} boutique, then walking out the front door while a clerk was helping another customer. The items were valued at $${V.watch}.`,
      `Police tracked him down through his credit card, which he had used to buy a pair of sunglasses ten minutes earlier.`,
      `He was charged with grand theft. He makes $${V.sal} million a year.`],
    q:{pol:[`He paid for the sunglasses. That's how we found him.`],atty:[`A misunderstanding. My client believed the items had been paid for by a member of his party.`],ply:[`I don't know what I was thinking. I really don't.`]}},
  fraud:{sev:2,g:[4,6,8],w:4,why:'an arrest on federal wire fraud charges',
    h:V=>[`${V.N} charged in $${V.mil} million fraud scheme`,`Feds: ${V.L} bilked elderly investors through fake real estate fund`,`${V.L} indicted on wire fraud, money laundering charges`],
    b:V=>[`Federal prosecutors say ${V.N} and two business partners solicited $${V.mil} million from about 60 investors, most of them retirees, for a real estate development that never existed.`,
      `Instead, the indictment says, the money paid for a yacht charter, a custom watch collection and ${possN(V.L)} mansion in ${V.city}. One 81-year-old investor lost her entire life savings and now lives with her daughter.`,
      `He was charged with wire fraud and money laundering and surrendered to FBI agents.`],
    q:{pol:[`These victims trusted him because he was famous. He counted on that.`],ptitle:'Assistant U.S. Attorney',vname:V=>`${V.P2(INC_F)} ${V.P2(LAST)}`,vtitle:'Investor',
       vic:[`I invested because he shook my hand and looked me in the eye. That money was supposed to take care of my husband's care.`],
       atty:[`My client was a passive investor who was deceived by his partners just like everyone else.`]}},
  hotel:{sev:1,g:[2,3],w:5,why:'a criminal mischief arrest for trashing a hotel suite',
    h:V=>[`${V.N} arrested after causing $${V.dmg} in damage to hotel suite`,`TV out the window, fire extinguisher sprayed: ${V.L} arrested at hotel`,`${V.L} charged with criminal mischief`],
    b:V=>[`Hotel staff called police after ${V.N} and several guests threw a 65-inch television, two lamps and a minibar out the window of his 14th-floor suite at ${V.hr}. The TV landed on a parked car.`,
      `Officers found the room flooded, a fire extinguisher emptied across the walls, holes punched in the drywall and a marble table split in half. Damage was estimated at $${V.dmg}.`,
      `He was charged with criminal mischief and reckless endangerment and paid for the damage the next morning.`],
    q:{pol:[`A television fell fourteen floors onto a street where people walk. We were lucky.`],atty:[`My client has paid for every cent of the damage.`],ply:[`It was a party that got out of hand. I'm embarrassed.`]}},
  chase:{sev:2,g:[4,6],w:5,why:'an arrest for fleeing police in a high-speed chase',
    h:V=>[`${V.N} arrested after high-speed police chase ends in ditch`,`${V.L} led officers on chase at ${V.mph2} mph`,`Police helicopter tracked ${V.L} during 20-minute pursuit`],
    b:V=>[`Officers tried to pull over ${possN(V.N)} ${V.car} for speeding at ${V.hr}. Instead of stopping, police say, he accelerated to ${V.mph2} mph and led them on a 20-minute chase through residential streets, blowing through eleven red lights.`,
      `The chase ended when his car hit a curb, rolled once and came to rest upside down in a drainage ditch. He climbed out and ran on foot before an officer tackled him in a backyard.`,
      `Police found a half-empty bottle of vodka and a loaded handgun in the car. He was charged with fleeing and eluding, resisting arrest and carrying a concealed weapon.`],
    q:{pol:[`He put every family on those streets at risk.`,`Our helicopter had him the whole time. There was nowhere to go.`],atty:[`My client panicked. He is grateful no one was hurt.`],ply:[`I was scared and I made it so much worse.`]}},
  bottle:{sev:2,g:[6,8],w:4,why:'an assault arrest after striking a club employee with a bottle',
    h:V=>[`${V.N} charged with smashing bottle over club employee's head`,`Waitress needs 30 stitches after ${V.L} attack`,`${V.L} arrested for assault with a deadly weapon`],
    b:V=>[`Witnesses told police ${V.N} became enraged when a server at ${V.club} cut off his table's bottle service at ${V.hr}. He grabbed a champagne bottle and swung it at the back of her head.`,
      `The server, ${V.vic}, ${V.vage}, was knocked unconscious. She needed 30 stitches to close a gash across her scalp and has since been diagnosed with a traumatic brain injury.`,
      `${V.L} was charged with aggravated assault with a deadly weapon.`],
    q:{pol:[`She never saw it coming. She had her back to him.`],vic:[`I get headaches every day now. I can't work. He's going to play football in a month.`],
       atty:[`My client was intoxicated and has no memory of the incident. He has entered treatment.`]}},
  massage:{sev:3,g:[10,12,15],w:3,why:'sexual misconduct allegations from multiple women',
    h:V=>[`${V.N} accused of sexual misconduct by ${V.nw} massage therapists`,`Lawsuits pile up against ${V.L}`,`${V.L} faces ${V.nw} civil suits alleging sexual misconduct`],
    b:V=>[`A total of ${V.nw} women, all licensed massage therapists, have filed civil lawsuits accusing ${V.N} of sexual misconduct during private sessions he booked through social media over a two-year span.`,
      `The suits describe a consistent pattern: ${V.L} insisting on sessions in hotel rooms, exposing himself, and pressuring the women for sexual acts. Two of the women say they left in tears; one says he grabbed her by the wrist when she tried to leave.`,
      `Police in ${V.city} opened a criminal investigation, and a grand jury is reviewing the case.`],
    q:{vic:[`I'm not doing this for money. I'm doing this so he can't do it to anybody else.`],vatty:[`This is not one bad night. This is a pattern, and the league knew about it.`],vname:()=>'One of the accusers',vtitle:'Massage therapist',vatitle:'Attorney for the women',
       atty:[`My client has never had a non-consensual encounter with anyone. These suits are a money grab.`],
       team:[`We take these allegations very seriously. %N% will be away from the team while the process plays out.`]}},
  sexbat:{sev:3,g:[12,15],w:2,why:'an arrest on a sexual battery charge',
    h:V=>[`${V.N} arrested on sexual battery charge`,`Woman tells police ${V.L} assaulted her in hotel suite`,`${V.L} charged with sexual battery`],
    b:V=>[`A ${V.vage}-year-old woman told police she was assaulted by ${V.N} in his hotel suite after meeting him at ${V.club}. She went to a hospital that night, where a forensic exam documented bruising on her arms and back.`,
      `According to the arrest affidavit, text messages she sent a friend from the suite's bathroom read: "please come get me" and "he won't let me leave."`,
      `${V.L} was arrested two days later and charged with sexual battery and false imprisonment.`],
    q:{pol:[`She did everything right. She went to the hospital and she told us the truth.`],vatty:[`Our client has been through a nightmare and asks for privacy.`],
       atty:[`The encounter was consensual, and the evidence will show that.`],team:[`%N% has been placed on the exempt list. We will cooperate fully with law enforcement.`]}},
  stalk:{sev:2,g:[6,8],w:4,why:'an arrest for stalking and violating a protective order',
    h:V=>[`${V.N} arrested for violating protective order, stalking ex`,`Police: ${V.L} sent ex-girlfriend 340 texts in one night`,`${V.L} charged with aggravated stalking`],
    b:V=>[`${possN(V.N)} ex-girlfriend, ${V.vic}, obtained a protective order against him in the spring. Police say he violated it at least nine times over the next month.`,
      `He sent her 340 texts in a single night, some threatening to "ruin her life," showed up at the salon where she works and sat in the parking lot for four hours, and had a friend leave a dead rose on her car with a note that read "I see you."`,
      `Officers found a GPS tracker hidden in the wheel well of her car. It was registered to an account in ${possN(V.L)} name.`],
    q:{pol:[`A tracker on her car. That's when this went from harassment to something much more dangerous.`],vic:[`I check my car every morning now. Every single morning.`],
       atty:[`My client wants nothing more than to move on with his life.`]}},
  arson:{sev:3,g:[10,12],w:2,why:'an arrest on arson charges',
    h:V=>[`${V.N} charged with setting ex-girlfriend's car on fire`,`Surveillance video shows ${V.L} pouring gasoline on Range Rover`,`${V.L} arrested on arson charge`],
    b:V=>[`Surveillance footage from an apartment complex in ${V.city} shows a man matching ${possN(V.N)} description pour a gas can over his ex-girlfriend's Range Rover at ${V.hr}, light a rag and run.`,
      `The fire spread to two neighboring cars and scorched the side of the building. Twelve residents were evacuated, including a woman in a wheelchair carried down the stairs by firefighters.`,
      `Investigators matched a receipt for a gas can, found in ${possN(V.L)} truck, to a gas station two miles away. He was charged with first-degree arson.`],
    q:{pol:[`There were families asleep twenty feet from that fire.`],vic:[`He told me if he couldn't have me, I wouldn't have anything. I didn't think he meant it like this.`],
       atty:[`My client was at home that night and we will prove it.`]}},
  cop:{sev:2,g:[4,6],w:4,why:'an arrest for assaulting a police officer',
    h:V=>[`${V.N} charged with assaulting officer during traffic stop`,`Bodycam: ${V.L} spits on, shoves officer`,`${V.L} arrested for battery on law enforcement`],
    b:V=>[`Body camera footage shows ${V.N} growing agitated after being pulled over for an illegal U-turn at ${V.hr}. When an officer asked him to step out of the car, he spat in the officer's face and shoved him into the side of the cruiser.`,
      `It took four officers and a Taser to get him into handcuffs. The first officer suffered a sprained wrist and a cut above his eye.`,
      `He was charged with battery on a law enforcement officer and resisting arrest with violence.`],
    q:{pol:[`It was an illegal U-turn. That's all it ever had to be.`],atty:[`My client felt targeted, and the stop escalated quickly. We will review all footage.`],ply:[`I disrespected that officer and I'm ashamed of it.`]}},
  hitrun:{sev:3,g:[10,12],w:3,why:'a hit-and-run arrest after striking a cyclist',
    h:V=>[`${V.N} charged in hit-and-run that left cyclist in ICU`,`Police: ${V.L} hit a cyclist and kept driving`,`${V.L} arrested after hit-and-run`],
    b:V=>[`Police say ${possN(V.N)} ${V.car} struck a cyclist, ${V.man}, ${V.mage}, from behind at ${V.hr} and kept going. A passing nurse found the man in a ditch, conscious but unable to move his legs.`,
      `${V.manL} suffered a broken pelvis, a fractured spine and a severe head injury. He spent eleven days in intensive care.`,
      `Investigators found ${possN(V.L)} car at a body shop two towns over the next morning, its windshield caved in and a piece of bicycle reflector lodged in the grille. The shop owner said ${V.L} offered him $20,000 cash to fix it quietly.`,
      `He was charged with leaving the scene of a crash involving serious bodily injury and evidence tampering.`],
    q:{pol:[`He left a man in a ditch and went to a body shop. That's the case.`],vic:[`I don't know if I'll ride again. I don't know if I'll walk without a cane again.`],
       atty:[`My client did not know he had struck a person. He believed he hit a deer.`],team:[`%N% has been placed on the exempt list.`]}},
  fatal:{sev:3,g:[15],w:1,why:'a fatal DUI crash',
    h:V=>[`${V.N} charged with DUI resulting in death`,`Woman killed after ${possN(V.L)} car hits hers at ${V.mph2} mph`,`"She never had a chance": ${V.L} charged in fatal crash`],
    b:V=>[`Police say ${V.N} was driving his ${V.car} at ${V.mph2} mph with a blood alcohol content of ${V.bac} when he rear-ended a Toyota Corolla at ${V.hr}. The Corolla burst into flames.`,
      `The driver, ${V.vic}, ${V.vage}, was trapped inside and died at the scene. Her dog was also killed. Neighbors who ran to help said they could hear her screaming.`,
      `Data from his car's computer showed he was still going ${V.mph2-4} mph two seconds before impact and never touched the brakes. A loaded gun was found in the car.`,
      `He was charged with DUI resulting in death and reckless driving resulting in death, and faces up to 46 years in prison.`],
    q:{pol:[`There is nothing I can say that will make this right for her family.`],vic:[`My sister was coming home from work. That's all she was doing.`],vname:V=>`${V.P2(INC_F)} ${V.vicL}`,vtitle:'Sister of the victim',
       atty:[`My client is heartbroken. He asks for prayers for the family.`],team:[`Our hearts are with the family. %N% will not play for us while this case is pending.`]}},
  piss:{sev:1,g:[2],w:4,why:'a public intoxication arrest',
    h:V=>[`${V.N} arrested for urinating on police cruiser`,`${V.L} arrested for public intoxication on ${V.street}`,`Police: drunk ${V.L} relieved himself on squad car`],
    b:V=>[`Officers on ${possN(V.city)} ${V.street} arrested ${V.N} at ${V.hr} after he urinated on the hood of a marked police cruiser, with an officer sitting inside it.`,
      `When told he was under arrest, police say, he offered the officer "a signed jersey and a hundred bucks" to forget about it. That made it worse.`,
      `He was charged with public intoxication, disorderly conduct and attempted bribery, the last of which was later dropped.`],
    q:{pol:[`Our officer was in the car at the time.`],atty:[`A minor matter. My client apologized on the spot.`],ply:[`My mom called me. That was worse than jail.`]}},
  threat:{sev:1,g:[2,3],w:4,why:'an arrest for threatening a radio host',
    h:V=>[`${V.N} arrested after threatening sports radio host`,`${V.L} charged with making threats over voicemails`,`"I know where you park": ${V.L} arrested`],
    b:V=>[`A ${V.city} sports radio host played voicemails on air in which a voice he identified as ${possN(V.N)} threatened to "split his skull open" over criticism of his play.`,
      `In one message the caller describes the host's car and the parking garage where he leaves it. Police traced the calls to a phone registered to ${V.L}.`,
      `He was charged with making terroristic threats.`],
    q:{pol:[`Specific threats with specific details. We take that seriously no matter who makes them.`],vic:[`I've been doing this 20 years. I've had players hate me. I've never had one describe my car.`],vname:V=>V.man,vtitle:'Sports radio host',
       atty:[`Venting frustration is not a crime. This will be dismissed.`],ply:[`I let the noise get to me. That's not who I want to be.`]}},
  fan:{sev:2,g:[4,6],w:5,why:'an assault arrest for attacking a fan',
    h:V=>[`${V.N} charged with breaking fan's jaw at shopping mall`,`Fan asked ${V.L} for a photo. He ended up in surgery.`,`${V.L} arrested after attacking fan`],
    b:V=>[`A fan approached ${V.N} at a ${V.city} shopping mall and asked for a photo. When ${V.L} declined, the fan, ${V.man}, ${V.mage}, muttered that he "couldn't catch anyway."`,
      `Mall security footage shows ${V.L} turning around and punching him in the face, knocking him backward into a kiosk, then kicking him twice in the stomach in front of the man's two children.`,
      `The fan's jaw was broken in two places and has been wired shut. ${V.L} was charged with felony battery.`],
    q:{pol:[`Words are not an excuse to break a man's jaw. Not in front of his kids.`],vic:[`I said something dumb. He broke my face for it. My kids were standing right there.`],
       atty:[`My client was provoked by a stranger who followed him for several minutes.`],ply:[`He said something, but there's nothing he could say that makes what I did okay.`]}},
  card:{sev:3,g:[10,12],w:2,why:'an armed robbery arrest',
    h:V=>[`${V.N} charged in armed robbery of high-stakes card game`,`Police: ${V.L} and two men robbed poker players at gunpoint`,`${V.L} arrested on armed robbery charges`],
    b:V=>[`Police say ${V.N} lost about $${V.cash} at a private poker game in a ${V.city} condo, left, and came back an hour later with two masked men carrying assault rifles.`,
      `The men forced six players to strip to their underwear and lie face-down on the floor while they emptied wallets and a safe. One player who hesitated was pistol-whipped and needed 14 stitches.`,
      `${V.L}, unmasked, collected his own losses back in cash, according to three witnesses. He was charged with armed robbery and aggravated battery.`],
    q:{pol:[`He didn't even wear a mask. Everyone in that room knew who he was.`],vic:[`He played cards with us for three hours, laughing. Then he came back with guns.`],
       atty:[`My client was not involved in any robbery. He left the game and went home.`],team:[`%N% has been placed on the exempt list while this matter proceeds.`]}},
  support:{sev:1,g:[2],w:3,why:'an arrest on an unpaid child support warrant',
    h:V=>[`${V.N} arrested on warrant for $${V.owed} in unpaid child support`,`${V.L} booked for failing to pay child support`,`Police serve ${V.L} warrant at team facility`],
    b:V=>[`${V.N} was arrested at a ${V.city} gas station on a warrant for $${V.owed} in unpaid child support owed to the mother of his six-year-old son.`,
      `Court records show he had missed 19 consecutive payments while posting photos from Cabo and Dubai. A judge had warned him twice.`,
      `He paid the full amount the next day and was released.`],
    q:{pol:[`It was a valid warrant. We served it.`],vic:[`I don't care about the money as much as I care that he hasn't called his son on his birthday in three years.`],vname:V=>`${V.P2(INC_F)} ${V.P2(LAST)}`,vtitle:'Mother of his son',
       atty:[`This was a paperwork dispute that has been fully resolved.`]}},
  pool:{sev:3,g:[10,12],w:2,why:'a weapons arrest after a shooting at his house party',
    h:V=>[`Two shot at ${possN(V.N)} pool party; ${V.L} charged`,`${V.L} fired into a crowd after fight at his home, police say`,`${V.L} arrested after shooting at mansion party`],
    b:V=>[`A fight broke out at a pool party at ${possN(V.N)} ${V.city} mansion around ${V.hr}. Police say ${V.L} went inside, came back with a handgun and fired four shots toward the group arguing near the cabana.`,
      `Two men were hit: one in the shoulder, one in the stomach. The second man underwent two surgeries and lost part of his intestine.`,
      `More than 100 guests fled, many climbing over walls. Officers found 31 shell casings on the property, not all from ${possN(V.L)} gun.`,
      `He was charged with two counts of aggravated battery with a firearm.`],
    q:{pol:[`It is a miracle nobody died. Thirty-one casings.`],vic:[`I came to a party. I'm leaving with a colostomy bag.`],vname:V=>V.man,vtitle:'Shooting victim',
       atty:[`My client fired warning shots after being threatened by armed intruders.`],team:[`%N% has been placed on the exempt list.`]}},
};
const INC_K=Object.keys(INC);
function mkIncident(p){let tot=0;INC_K.forEach(k=>tot+=INC[k].w);let x=R()*tot,k=INC_K[0];for(const kk of INC_K){x-=INC[kk].w;if(x<=0){k=kk;break;}}
  return {k,s:ri(1,2e9),g:pick(INC[k].g)};}
function incVars(p,t,inc){
  const r=seeded(inc.s),P2=a=>pickS(r,a),ri2=(a,b)=>a+Math.floor(r()*(b-a+1)),nm=()=>`${P2(FIRST)} ${P2(LAST)}`;
  const city=r()<.6&&t?t.city:P2(INC_CITY),vicF=P2(INC_F),vicL=P2(LAST),man=nm();
  const h=ri2(1,4),m=ri2(0,59);
  return {r,P2,nm,N:fname(p),L:p.l,pos:p.pos,city,city2:P2(INC_CITY.filter(c=>c!==city)),hr:`${h}:${String(m).padStart(2,'0')} a.m.`,
    day:P2(['a Sunday morning','a Tuesday night','the morning after a road win','the team\'s day off','a Saturday night','a Monday night']),
    road:P2(['Interstate 95','I-10','the Beltway','Highway 101','I-75','the expressway','Route 66','I-35']),street:P2(['Bourbon Street','Broadway','the Strip','Ocean Drive','Sixth Street','Peachtree Street']),
    county:P2(['Dade','Harris','Clark','Fulton','Maricopa','Orange','Cook','Dallas','Wayne','Hennepin']),
    car:P2(INC_CAR),club:P2(INC_CLUB),bac:'0.'+ri2(14,24),mph:ri2(88,128),mph2:ri2(126,168),bail:(ri2(5,50)*1000).toLocaleString(),
    tab:(ri2(6,40)*1000).toLocaleString(),lbs:ri2(12,60),gr:ri2(180,900),gr2:ri2(4,28),cash:(ri2(40,380)*1000).toLocaleString(),watch:(ri2(38,190)*1000).toLocaleString(),
    sal:(Math.max(1,Math.round((p.salary||2)*10)/10)).toFixed(1),mil:(ri2(18,96)/10).toFixed(1),dmg:(ri2(25,140)*1000).toLocaleString(),owed:(ri2(120,480)*1000).toLocaleString(),nw:ri2(3,22),
    vic:`${vicF} ${vicL}`,vicF,vicL,vage:ri2(22,41),man,manL:man.split(' ')[1],mage:ri2(24,58),
    cop:`${P2(INC_RANK)} ${nm()}`,copT:`${city} Police Department`,atty:nm(),vatty:nm()};
}
const INC_TEAM=[[`We are aware of the incident involving %N% and are gathering more information. We will have no further comment at this time.`,`We expect our players to conduct themselves responsibly. We have spoken with %N% and will let the legal process run its course.`,`Disappointing. He knows better and he'll be held accountable.`],
  [`We are deeply troubled by what we have learned. %N% will be held accountable by this organization as well as by the league.`,`The conduct described in the police report is unacceptable. We support the league's decision.`,`We have reached out to the people who were hurt. Our focus is on them right now, not on football.`],
  [`We are sickened by the allegations. %N% has been placed on the commissioner's exempt list and will not be at our facility.`,`There is no place in this organization, or in this league, for what is described here. We fully support the league's decision.`,`Our thoughts are with the victims. Football does not matter today.`]];
function incStory(e,p,t){
  const inc=e.inc,D=INC[inc.k];if(!D)return null;const V=incVars(p,t,inc),r=V.r,sev=D.sev,g=e.g;
  const fix=q=>String(q).replace(/%N%/g,V.N).replace(/%L%/g,V.L).replace(/a\.m\.\./g,'a.m.');const pull=a=>a&&a.length?fix(typeof (a=pickS(r,a))==='function'?a(V):a):'';
  const head=pickS(r,D.h(V)),body=D.b(V).filter(Boolean).map(fix).map(b=>['acct',b]);
  /* say where it happened when the account itself doesn't, so the police department quoted below makes sense */
  if(V.city&&body.length&&!body.map(b=>b[1]).join(' ').includes(V.city)&&!head.includes(V.city))body.splice(1,0,['acct',V.city===t.city?`It happened in ${V.city}.`:`It happened in ${V.city}, away from ${possT(t)} home city.`]);
  const qs=D.q||{},quotes=[];
  if(qs.pol)quotes.push([qs.ptitle?V.nm():V.cop,qs.ptitle||V.copT,pull(qs.pol),'acct']);
  if(qs.vic)quotes.push([qs.vname?qs.vname(V):(body.map(b=>b[1]).join(' ').includes(V.man)?V.man:V.vic),qs.vtitle||'Victim',pull(qs.vic),'acct']);
  if(qs.vatty)quotes.push([V.vatty,qs.vatitle||'Attorney for the victim',pull(qs.vatty),'acct']);
  quotes.push([`${t.city} ${t.name}`,'Team statement',qs.team&&r()<.7?pull(qs.team):fix(pickS(r,INC_TEAM[sev-1])),'ban']);
  if(qs.ply&&r()<.6)quotes.push([V.N,`${p.pos}, ${cn(t)}`,pull(qs.ply),'ban']);else if(qs.atty)quotes.push([V.atty,`Attorney for ${V.N}`,pull(qs.atty),'acct']);
  if(qs.lg)quotes.push(['League office','Statement',pull(qs.lg),'ban']);
  const cnt=p.susN||1,bk=backupOf(p);
  const len=g>=15?`The league suspended him ${nWord(g)} games, effectively the full season, and said it could extend the ban if he is convicted.`:sev===3?`The league suspended him ${nWord(g)} games, one of the longest bans it has ever handed down, without waiting for the criminal case to be resolved.`:`The league suspended him ${nWord(g)} game${g===1?'':'s'} under the personal conduct policy.`;
  const tail=[['ban',len],['ban',cnt>1?`It is the ${ordW(cnt)} suspension of his career.`:''],['next',bk?`${fname(bk)} (${bk.ovr} OVR) will take his place in the lineup.`:'']];
  return mkStory({k:'sus',tag:'Suspension',s:48+(p.ovr-75)+g*2+sev*8+(p.tid===G.user?15:0),h:head,
    dek:pickS(r,[`What police say happened, and what it costs ${cn(t)}.`,`The arrest report, the statements, and the fallout.`,`Inside the incident that cost ${V.L} ${nWord(g)} game${g===1?'':'s'}.`]),
    body:[...body,...tail],quotes,facts:[['Games',g],['Charge',cap1(D.why.replace(/^an? /,''))],['Replacement',bk?`${bk.l} (${bk.ovr})`:'—']],pid:p.id,act:'player',v:p.id});
}

/* ---------- suspensions ---------- */
const SUS_TALE={
  'violating the league\'s substance-abuse policy':(p,t,r)=>[`The league announced that ${fname(p)} violated its substance-abuse policy after a positive test, according to a source familiar with the case.`,pickS(r,[`He will not contest the ruling.`,`His camp has said he plans to appeal, but appeals rarely succeed.`])],
  'violating the personal conduct policy':(p,t,r)=>[`${fname(p)} was disciplined under the personal conduct policy following ${pickS(r,[`an altercation outside ${aOf(cn(t))} ${cn(t)} restaurant last month`,`a heated confrontation with a fan at a team event`,`an incident at a nightclub that was caught on video`,`a dispute with a team staffer that spilled into public view`])}.`,`The league said it reviewed police reports and interviewed several witnesses before handing down the ban.`],
  'a performance-enhancing drug violation':(p,t,r)=>[`${fname(p)} tested positive for a banned performance-enhancing substance, the league confirmed.`,pickS(r,[`He said he took an over-the-counter supplement and did not know it contained the substance.`,`He declined to say how the substance ended up in his system.`])],
  'an illegal hit on a defenseless player':(p,t,r)=>{const g=thisWeekGame(p.tid),op=g?T(g.h===p.tid?g.a:g.h):null;const vic=op?roster(op.id).filter(q=>['QB','WR','TE'].includes(q.pos)).sort((a,b)=>b.ovr-a.ovr)[0]:null;
    return [`The ban stems from a helmet-first hit${vic?` on ${cn(op)} ${posW(vic.pos)} ${fname(vic)}`:''}${g?' on Sunday':''}. No flag was thrown on the play, but the league office reviewed the film and acted quickly.`,vic?`${fname(vic)} ${r()<.5?'was evaluated for a concussion and cleared':'left the game and did not return'}.`:''];},
  'repeated unsportsmanlike conduct':(p,t,r)=>[`${fname(p)} has drawn a string of taunting and unsportsmanlike penalties this season, and a shove of an official after Sunday's whistle was the final straw.`,`The league said the pattern, not any single play, drove the decision.`],
  'an off-field arrest':(p,t,r)=>[`${fname(p)} was arrested ${pickS(r,['last month','over the weekend','earlier this year'])} on ${pickS(r,['DUI charges','a reckless driving charge after police clocked him at 112 mph','a disorderly conduct charge outside a downtown bar','charges stemming from a late-night fight'])} in ${t.city}.`,`The legal case is still pending, but the league did not wait for it to play out.`],
};
function thisWeekGame(tid){const wk=G.phase==='playoffs'&&G.po?G.po.rounds[G.po.round]:G.sched&&G.sched[G.week];return wk?wk.find(g=>g.h===tid||g.a===tid)||null:null;}
function susStory(e,p,t){
  if(e.inc){try{const st=incStory(e,p,t);if(st)return st;}catch(err){console.error(err);}}
  const r=seeded(p.id*53+G.year*7+(G.week||0)),cnt=p.susN||1,bk=backupOf(p),pl=wxPlayerPulse(p,t),nx=wxNextOpp(t.id);
  const tale=(SUS_TALE[e.why]||(()=>[`${fname(p)} was suspended for ${e.why}.`]))(p,t,r).filter(Boolean);
  /* the lead already names him: the next sentence calls him he */
  if(tale[0])tale[0]=tale[0].startsWith(fname(p)+' ')?'He '+tale[0].slice(fname(p).length+1):tale[0].replace(fname(p),'he');
  const hist=cnt>1?`This is the ${ordW(cnt)} suspension of his career, and the league's escalating penalties are starting to show.`:`It is the first suspension of his career.`;
  const stakesLine=pl.mvpRk>0&&pl.mvpRk<=5?`The timing is brutal: ${p.l} sat No. ${pl.mvpRk} on the MVP ladder, and missing ${plz(e.g,'game')} could cost him the trophy.`
    :pl.contractYr?`Worse, he is in a contract year, and missing ${plz(e.g,'game')} over an avoidable ban won't help at the negotiating table.`
    :nx?`The stretch starts right away ${nx.home?'at home against':'at'} ${cn(nx.opp)} (${recStr(nx.opp)})${nx.div?`, ${aOf(divName(t))} ${divName(t)} showdown`:''}.`:'';
  const body=[`The league suspended ${cn(t)} ${({QB:'quarterback',RB:'running back',WR:'receiver',TE:'tight end',OL:'offensive lineman',DL:'defensive lineman',LB:'linebacker',CB:'cornerback',S:'safety',K:'kicker',P:'punter'})[p.pos]||p.pos} ${fname(p)} ${nWord(e.g)} game${e.g===1?'':'s'} for ${e.why}.`,...tale,hist,
    ['next',bk?`${fname(bk)} (${bk.ovr} OVR) is expected to take his place${bk.ovr<p.ovr-8?`, a steep drop-off from the ${p.ovr}-rated starter`:''}. ${G.phase!=='regular'||!(t.w+t.l)?`${cn(t)} will open the ${G.year} season without him.`:`${cn(t)} ${vb(t,'is','are')} ${recStr(t)} and ${pct(t)>=.6?'can ill afford a hiccup in the race':'needs every bit of help it can get'}.`}`:''],['stakes',stakesLine]].map(b=>Array.isArray(b)?b:['lead',b]);
  const quotes=[[`${t.city} ${t.name}`,'Team statement',qpick(r,[`We are disappointed. ${fname(p)} knows the standard we hold ourselves to in ${t.city}, and now ${bk?bk.l:'the next man up'} has to step in.`,...QB.susTeam,`We are aware of the league's decision and will respect the process. We have addressed the matter internally.`]),'lead'],
    [fname(p),`${p.pos}, ${cn(t)}`,cnt>1?pickS(r,[`I know I've said it before. This time I mean it. I'm getting help.`,`I let my teammates in ${t.city} down again. No excuses.`]):qpick(r,[`I let my teammates down${nx?`, especially with ${cn(nx.opp)} up next`:''}. I take full responsibility.`,...QB.susPlayer,`I disagree with the decision, but I'll accept it and move on.`]),'stakes']];

  return mkStory({k:'sus',tag:'Suspension',s:42+(p.ovr-75)+e.g*2+(cnt>1?6:0)+(pl.mvpRk>0&&pl.mvpRk<=5?8:0)+(p.tid===G.user?15:0),h:cnt>1?`${fname(p)} suspended again, out ${nWord(e.g)} game${e.g===1?'':'s'}`:`League suspends ${fname(p)} ${nWord(e.g)} game${e.g===1?'':'s'}`,
    dek:`${cn(t)} ${vb(t,'loses','lose')} ${aOf(p.ovr)} ${p.ovr}-rated ${posW(p.pos)} for ${plzW(e.g,'game')}${bk?`, and ${fname(bk)} steps in`:''}.`,body,quotes,

    facts:[['Games',e.g],['Career bans',cnt],['Replacement',bk?`${bk.l} (${bk.ovr})`:'—']],pid:p.id,act:'player',v:p.id});
}

/* ---------- injuries ---------- */
/* is this injury the end of the team's season? (eliminated in this playoff game, or out of the race with fewer games left than weeks out) */
function injSeasonEnd(e,p){
  const tid=e.tid!=null?e.tid:p.tid;if(tid==null)return null;
  if(G.phase==='playoffs'&&G.po){const P=G.po,rd=P.round,g=(P.rounds[rd]||[]).find(x=>x.played&&(x.h===tid||x.a===tid));if(!g)return null;
    if(g.l===tid)return {po:1,g,rd,opp:g.w};if(rd===3&&g.w===tid)return {champ:1,g};return null;}
  if(G.phase==='regular'){const left=G.sched.length-G.week-1;if(e.wks<=left)return null;const t=T(tid);
    if(left<=0)return seedOrder(t.conf).slice(0,7).some(x=>x.id===tid)?null:{reg:1,left:0};
    return playoffOdds()[tid]?.lock==='out'?{reg:1,left}:null;}
  return null;
}
function injEndStory(e,p,t,X){
  const r=seeded(p.id*67+G.year*7+(X.po?X.rd*5:G.week)),P=a=>pickS(r,a.filter(Boolean));
  const N=fname(p),L=p.l,C=cn(t),inj=e.t,season=e.wks>=99,wks=`${nWord(e.wks)} week${e.wks===1?'':'s'}`,star=p.ovr>=85,sr=p.s&&p.s.gp?perfLine(p.s,p.pos):'',rec=recStr(t);
  const g=X.po?X.g:thisWeekGame(t.id),O=g?T(g.h===t.id?g.a:g.h):null,OC=O?cn(O):'',sc=g&&g.played?`${Math.max(g.hs,g.as)}–${Math.min(g.hs,g.as)}`:'';
  const rdN=X.po?(X.rd===3?CUP:RNAMES[X.rd].toLowerCase().replace(/s$/,'')):'',rdS=X.po?['wild card','divisional','conference title',CUP][X.rd]:'',seed=X.po?seedNo(t.id):0,inj1=cap1(an(inj));
  let h,dek,open;
  const fin=X.po&&X.rd===3;   /* the title game: nobody "moves on", the other side lifts the trophy, and the loser's year ends one win from a title */
  if(fin){
    h=P([`${L} goes down, and ${C} ${vb(t,'falls','fall')} short in the ${CUP}`,`So close: ${C} ${vb(t,'loses','lose')} the ${CUP} and ${L} with it`,`${possT(t)} title hopes end with ${L} on the sideline`,O&&`${OC} ${vb(O,'wins','win')} it all; ${C} ${vb(t,'loses','lose')} the game and ${L}`,star&&`${C} needed ${L} in the ${CUP}. They lost him, then the game`]);
    dek=P([O&&`${OC} lifted the trophy. ${C} ${vb(t,'was','were')} left to wonder what might have been with ${L}.`,`One win from a title, and without their ${p.pos} when it mattered most.`,season?`A season-ending injury in the last game of the season.`:`The ${inj} would have cost him ${wks}. The offseason will cover it.`]);
    open=P([`${N} went down in the ${CUP} and did not return. ${C} lost ${sc} to ${OC}, one win short of a championship.`,`The ${CUP} will be remembered in ${t.city} for the ${sc} final, and for the moment ${N} stayed down.`,`${C} reached the ${CUP} with ${N} leading the way. He left with ${an(inj)}, and ${OC} pulled away to win it ${sc}.`]);
  }else if(X.po){
    h=P([`${possT(t)} season ends in pain: ${L} hurt in ${rdN} loss`,`Heartbreak in ${t.city}: ${L} goes down as ${C} ${tv(C,'falls')}`,`${L} injury caps a cruel ${rdS} exit for ${C}`,`${C} ${tv(C,'goes')} out with ${L} on the sideline`,star&&`A star goes down, and ${possT(t)} season goes with him`,O&&`${N} hurt, ${C} eliminated by ${OC}`,`${C} out of the playoffs, ${L} out with ${an(inj)}`,`${inj1} and ${aOf(sc)} ${sc} loss end ${possT(t)} year`,`Losing ${L} was the one thing ${C} couldn't survive`]);
    dek=P([`He left the game, and ${C} never recovered.`,season?`A season-ending injury in a season that just ended.`:`The ${inj} would have cost him ${wks}. There are no more weeks.`,`${C} needed its ${p.pos} more than ever. It didn't have him.`,O&&`${OC} moves on. ${C} ${tv(C,'is')} left wondering what might have been.`,`What might have been, if ${L} had stayed on the field.`,`The final snapshot of ${possT(t)} ${G.year}: ${N} on the sideline.`]);
    open=P([`${N} went down against ${OC} in the ${rdN} and did not return. ${C} lost ${sc}, and just like that the season was over.`,`The ${rdN} loss to ${OC} will be remembered for two things: the ${sc} final, and the moment ${N} stayed down.`,`${C} had hoped ${N} would carry them past ${OC}. Instead the ${p.pos} left with ${an(inj)}, and ${C} fell ${sc}.`,`There was still a game to win when ${N} was helped off. ${C} couldn't win it without him, falling ${sc} to ${OC}.`,star&&`Losing your best player hurts in any week. Losing ${N} in the ${rdN}, in a game ${C} went on to lose ${sc}, is the kind of thing that stays with a franchise.`]);
  }else{
    h=P([`${L} injury closes a lost season for ${C}`,`${possT(t)} ${G.year} ends early for ${L}`,`One more blow for ${C}: ${L} done for the year`,`${C} shuts down ${L} for the rest of ${G.year}`,`Nothing left to play for, and now ${C} ${tv(C,'loses')} ${L} too`,X.left===0&&`Final-week injury for ${L} as ${C} closes at ${rec}`,`${inj1} ends ${L}${L.endsWith('s')?"'":"'s"} season`]);
    dek=P([season?`A season-ending injury, in a season that was already lost.`:X.left?`The timeline is ${wks}. ${C} ${tv(C,'has')} ${nWord(X.left)} game${X.left===1?'':'s'} left, and none of them matter.`:`The timeline is ${wks}. The season is already over.`,`With the playoffs out of reach, there is no reason to rush him back.`,`${C} (${rec}) will finish the year without him.`,`The recovery now runs into the offseason.`,`A rough year ends the way it went.`]);
    open=P([X.left?`${C} ${posW(p.pos)} ${N} suffered ${an(inj)}${O?` against ${OC}`:''}, and with the team already eliminated, his season is over.`:`${C} ${posW(p.pos)} ${N} suffered ${an(inj)}${O?` against ${OC}`:''} in the final game of the year.`,`${possT(t)} season was already over in every way that counts. Now it is over for ${N}, too: ${an(inj)}${O?` suffered against ${OC}`:''}.`,`${N} will not play again in ${G.year}. The ${inj}${O?` came against ${OC}`:''}, and ${C}, out of the playoff race, will not bring him back.`]);
  }
  const body=[['lead',open],
    ['season',sr?P([`It ends a season in which he put up ${sr} in ${p.s.gp} game${p.s.gp===1?'':'s'}.`,`He finishes ${G.year} with ${sr}. It deserved a better ending.`,`His year in numbers: ${sr}.`]):`He is ${aOf(p.ovr)} ${p.ovr}-rated ${posW(p.pos)} in his ${ordW(Math.max(1,p.age-21))} season.`],
    ['after',season?P([`It is a serious injury, and his status for ${G.year+1} is not yet clear.${p.age>=31?` At ${p.age}, the road back will not be easy.`:''}`,`The rehab will take most of the offseason.${p.age>=31?` He turns ${p.age+1} before next season.`:''}`]):P([`On a normal timeline the ${inj} would cost about ${wks}. He should be ready well before ${G.year+1}.`,`Doctors expect a full recovery long before training camp.`,`The good news, if there is any: he has the whole offseason to heal.`])],
    ['after',X.po?P([`${C} ${tv(C,'finishes')} ${rec}${seed?` as the No. ${seed} seed in the ${CONF_S[t.conf]}`:''}.`,`The year ends at ${rec}, ${X.rd===0?'one and done in the playoffs':X.rd===2?'one win short of the '+CUP:X.rd===3?'one win short of a title':'short of where they wanted to be'}.`,p.yrs<=1?`His contract is up, which makes it a complicated offseason in ${t.city}.`:`${coachN(t)} now turns to an offseason that starts sooner than anyone wanted.`])
      :P([`${C} ${tv(C,'sits')} at ${rec}.`,p.yrs<=1?`His contract is up. This may have been his last game in ${t.city}.`:`${coachN(t)} has bigger questions to answer this offseason.`,`The focus now is next year.`])]];
  const quotes=[[coachN(t),`${C} general manager`,X.po?qpick(r,[`It's a cruel game. ${L} gave us everything this year, and it ends with him in the training room.`,`You never want it to end like that — losing to ${OC||'them'} and losing ${L} on the same night.`,`He was the first one I checked on after the game. That's who ${L} is to ${t.city}.`,`This isn't how ${possN(L)} story ends. He'll be back, and so will we.`])
    :qpick(r,[`There's no reason to rush ${L}. Get healthy, and we go again next year.`,`It's been that kind of year in ${t.city}. We'll shut him down and do it right.`,`${L} is too important to what we're building. A full offseason matters more than these last games.`]),'lead']];
  if(r()<.6)quotes.push([N,`${C} ${p.pos}`,X.po?qpick(r,[`I wanted to be out there with my guys against ${OC||'them'}. That's the part that hurts most.`,`Nothing hurts worse than watching the clock run out on our season from the sideline.`,`I'll heal. I'm hurting more for my teammates. They left everything out there.`])
    :qpick(r,[`Not how I wanted to finish in ${t.city}. I'll be ready for next year.`,`It's been a long year. Next season starts now for me.`]),'after']);

  return mkStory({k:'inj',tag:'Injury',s:(X.po?58:42)+(p.ovr-75)+(star?8:0)+(t.id===G.user?15:0),h,dek,body,quotes,
    facts:[['Out',season?'Season +':'Rest of year'],['OVR',p.ovr],['Final record',rec]],pid:p.id,act:'player',v:p.id});
}
/* what the injured player meant to his team, in one sentence: his share of the team's production and where he ranks, never his raw line (the season card shows it) */
function injRole(p,t,r){
  const k={QB:'pY',RB:'rY',WR:'cY',TE:'cY',DL:'sk',LB:'tk',CB:'dI',S:'dI'}[p.pos];if(!k||(p.s.gp||0)<3)return '';
  const v=p.s[k]||0;if(v<=0)return '';const tot=G.players.filter(q=>q.tid===t.id||q.id===p.id).reduce((a,q)=>a+(q.s[k]||0),0),sh=tot?Math.round(v/tot*100):0,rk=seasonRank(p,k),lab=WX_LAB[k]||{tk:'tackles'}[k]||k;
  const C=cn(t),poss=possT(t);
  if(k==='pY')return rk<=8?pickS(r,[`He was the league's ${ordW(rk)}-leading passer, and ${C} built its offense around him.`,`Only ${nWord(rk-1)} quarterback${rk===2?' has':'s have'} thrown for more yards this season.`].filter((x,i)=>i===0||rk>1)):lpick(r,[`${C} ${vb(t,'loses','lose')} its starting quarterback, who ranks ${ordW(rk)} in passing yards.`,`Losing the starting quarterback changes the whole plan for ${C}.`,`${C} now ${vb(t,'has','have')} to win without its starting quarterback.`]);
  if(sh>=40)return lpick(r,[`He accounts for ${sh}% of ${poss} ${lab}. Nobody else on the roster comes close.`,`Almost half of ${poss} ${lab} have been his (${sh}%), and that production has to come from somewhere now.`,`He has ${sh}% of ${poss} ${lab}, more than anyone else on the roster.`].filter((x,i)=>i!==1||sh<55));
  if(rk&&rk<=10)return pickS(r,[`He ranks ${ordW(rk)} in the league in ${lab}.`,`Only ${nWord(rk-1)} player${rk===2?' has':'s have'} more ${lab} this season.`].filter((x,i)=>i===0||rk>1));
  if(sh>=25)return `He has ${sh}% of ${poss} ${lab}.`;
  return '';
}
function injStory(e,p,t){
  const r=seeded(p.id*61+G.year*3+(G.week||0)),bk=backupOf(p),g=thisWeekGame(p.tid),op=g?T(g.h===p.tid?g.a:g.h):null,season=e.wks>=99;
  const N=fname(p),L=p.l,C=cn(t),inj=e.t,wk=nWord(e.wks),wks=`${wk} week${e.wks===1?'':'s'}`,star=p.ovr>=85,gap=bk?p.ovr-bk.ovr:99,good=pct(t)>=.6,bad=pct(t)<.4;
  const pl=wxPlayerPulse(p,t),nx=wxNextOpp(t.id),P=a=>pickS(r,a.filter(Boolean));
  const h=season?P([pl.mvpRk>0&&pl.mvpRk<=3?`MVP contender ${N} out for the season with ${an(inj)}`:'',`${N} out for the season with ${an(inj)}`,`Season over for ${N}`,`${C} ${tv(C,'loses')} ${N} for the year`,`${inj[0].toUpperCase()+inj.slice(1)} ends ${possN(L)} season`,star&&`Gut punch: ${C} star ${L} done for ${G.year}`,`${L} to miss the rest of ${G.year}`,good&&`${possN(C)} title push takes a brutal hit`])
    :P([`${N} out ${wks} with ${an(inj)}`,`${L} to miss ${wks}`,`${C} without ${L} for ${wks}`,`${an(inj)[0].toUpperCase()+an(inj).slice(1)} shelves ${L}`,e.wks>=4&&`${L} hits injured reserve`,`${C} ${p.pos} ${L} week-to-week`,e.wks<=4&&`Short-term setback: ${L} out ${wks}`,star&&`Big blow: ${C} ${tv(C,'loses')} ${L} for ${wks}`,bk&&gap<=4&&`${bk.l} gets his shot as ${L} heals`]);
  const dek=season?P([pl.mvpRk>0&&pl.mvpRk<=5?`He sat No. ${pl.mvpRk} on the MVP ladder. Now his season is over.`:'',`${cap1(aOf(p.ovr))} ${p.ovr}-rated ${posW(p.pos)} gone, and the depth chart gets a hard look.`,`${C} ${vb(t,'has','have')} to rebuild the ${posW(p.pos)} room on the fly.`,bk?`${bk.l} inherits the job. The rest of the season may hinge on him.`:`No healthy backup at ${p.pos}. Expect a phone call to free agency.`,good?`The ${recStr(t)} start was built with ${L} on the field.`:`One more problem for a team that didn't need it.`,`Medical staff confirmed the ${inj}. Here's the fallout.`])
    :P([bk?`${gap<=5?`${bk.l} is a capable fill-in. The drop may be smaller than it looks.`:gap<=12?`With ${bk.l} stepping in, opponents will go right at the spot.`:`The drop to ${bk.l} is a long way down.`}`:`${C} ${tv(C,'has')} nobody healthy behind him at ${p.pos}.`,op?`It happened against ${cn(op)}. The timeline is ${wks}.`:`The timeline is ${wks}. The schedule doesn't wait.`,`${cap1(wks)} of ${C} football without its ${p.pos}${star?' and one of its best players':''}.`,good?`A contender has to tread water until he's back.`:bad?`Rough season, rougher news.`:`A team on the bubble loses ${aOf(p.ovr)} ${p.ovr}-rated starter.`,`How ${C} ${tv(C,'plans')} to cover for the ${inj}.`]);
  const open=season?P([`${C} ${posW(p.pos)} ${N} is done for the year with ${an(inj)}${op?`, suffered against ${cn(op)}`:''}.`,`The diagnosis came back and it was the one nobody wanted: ${an(inj)}. ${N} will not play again this season.`,`${possN(N)} ${G.year} season is over.${op?` The ${inj} happened against ${cn(op)}, and the team confirmed the news this week.`:` The team confirmed the ${inj} this week.`}`])
    :P([`${C} ${posW(p.pos)} ${N} will miss about ${wks} with ${an(inj)}${op?`, suffered against ${cn(op)}`:''}.`,`${N} is expected back in roughly ${wks}. The ${inj} ${op?`came in the game against ${cn(op)}`:'came late in the week'}.`,`Team doctors put ${possN(N)} ${inj} at ${wks}, give or take.`,`${op?`Against ${cn(op)}, `:''}${N} went down and didn't return. The verdict: ${an(inj)}, ${wks}.`]);
  const extraCtx=pl.mvpRk>0&&pl.mvpRk<=5?(season?`It also upends the MVP race, where ${L} sat No. ${pl.mvpRk} before the injury.`:`It threatens his MVP bid too — ${L} was No. ${pl.mvpRk} on the ladder before going down.`)
    :pl.contractYr&&season?`Complicating matters further: ${L} is in the final year of his contract and now heads toward free agency rehabbing ${an(inj)}.`
    :nx&&G.phase==='regular'?lpick(r,[`The first test without him comes right away ${nx.home?'at home against':'at'} ${cn(nx.opp)} (${recStr(nx.opp)})${nx.div?` in ${aOf(divName(t))} ${divName(t)} matchup`:''}.`,`${C} ${nx.home?vb(t,'hosts','host'):vb(t,'visits','visit')} ${cn(nx.opp)} (${recStr(nx.opp)}) next.`,`Next on the schedule: ${nx.home?'':'at '}${cn(nx.opp)}, ${recStr(nx.opp)}${nx.div?`, a division game`:''}.`]):'';
  const body=[['lead',open],
    ['lead',injRole(p,t,r)||`He is ${aOf(p.ovr)} ${p.ovr}-rated starter in his ${ordW(Math.max(1,G.year-((p.org&&p.org.y)||G.year-Math.max(0,p.age-22))+1))} season.`],
    ['stakes',extraCtx],
    ['next',bk?`${lpick(r,[`${fname(bk)} (${bk.ovr} OVR) steps in.`,`The job goes to ${fname(bk)} (${bk.ovr} OVR).`,`Next up is ${fname(bk)}, rated ${bk.ovr}.`,`${fname(bk)} (${bk.ovr}) takes over.`,`That puts ${fname(bk)} (${bk.ovr} OVR) in the lineup.`])} ${bk.ovr>=p.ovr-5?P(['The drop-off may be smaller than feared.','The staff likes what he has shown in practice.','He has been waiting for this chance.']):bk.ovr>=p.ovr-12?(bk.ovr>=84?P([`At ${bk.ovr} he would start for plenty of teams, so the drop is real but survivable.`,`Few teams have a backup that good. It is still a step down from ${L}.`]):P(['It is a real downgrade, and opponents will test him.','Expect the game plan to change around him.','He will need help from the scheme.'])):lpick(r,['It is a massive downgrade, and the front office may look to free agency.','Nobody in the building is pretending this is a like-for-like swap.','Do not be surprised if a veteran gets signed this week.','The gap is big enough that a trade or signing would not be a surprise.','Expect the phone lines to free agency to stay open.','The coaching staff will have to scheme around a real hole.','It is the kind of drop-off that shows up on film right away.','Opposing coordinators will notice the change immediately.'])}`:`${C} ${tv(C,'has')} no healthy backup at the position and will need to sign one.`],
    ['stakes',G.phase==='playoffs'?P([`${C} ${tv(C,'is')} still alive, but the road just got harder.`,`${C} ${tv(C,'moves')} on in the playoffs without him.`,`The playoff run continues. It just continues without ${L}.`]):t.w+t.l<4?P([`It is only ${recStr(t)}, so there is time to adjust. That is the good news for ${C}.`,`There is a lot of season left, which is both the good news and the bad news for ${C}.`,`${C} ${vb(t,'loses','lose')} him before the season has found its shape.`]):`At ${recStr(t)}, ${C} ${pct(t)>=.6?P([`still ${vb(t,'controls','control')} ${vb(t,'its','their')} own playoff path`,`${vb(t,'has','have')} some margin to work with`,'can afford to tread water']):pct(t)>=.4?P([`${vb(t,'was','were')} already fighting to stay in the race`,`${vb(t,'has','have')} very little room for a slump`,`${vb(t,'is','are')} right on the playoff bubble`]):P([`${vb(t,'was','were')} already in a hole, and this makes the climb steeper`,`${vb(t,'is','are')} running out of season`,'may start looking toward next year'])}.`]];
  /* proportion: a week or two for a role player is a short item, not a feature */
  if(!season&&e.wks<=2&&p.ovr<80&&!(pl.mvpRk>0&&pl.mvpRk<=5))body.splice(2,1),body.splice(3,1);
  const quotes=[[coachN(t),`${C} general manager`,qpick(r,[`You hate it for ${L}. He's put so much into this season. ${bk?`Now ${bk.l} gets his turn.`:`Somebody else has to step up now.`}`,nx?`${cn(nx.opp)} ${tv(cn(nx.opp),"isn't")} going to wait for us to get healthy. We have to rally around ${bk?bk.l:'the room'} right now.`:'',season?`${L} will come back from this. I've seen how he works.`:`${cap1(wks)}. We'll survive ${wks} and hold the line until ${L} gets back.`,...QB.injTeam,bk?`${bk.l} has been preparing like a starter all year. He's ready.`:`We'll look at every option to fill that spot.`]),'next']];
  if(r()<.6)quotes.push([fname(p),`${C} ${p.pos}`,qpick(r,[season?`This one hurts — especially with what this group was building in ${t.city}. I'll be back stronger.`:`I'll be back before you know it. ${bk?`${bk.l} is going to hold it down while I heal.`:`Keep the seat warm.`}`,...QB.injPlayer,`Frustrating. I felt something on that play and knew right away.`,`I'm going to be the loudest guy on the sideline until I'm cleared.`]),'lead']);

  return mkStory({k:'inj',tag:'Injury',s:45+(p.ovr-75)+(season?25:e.wks*1.5)+(pl.mvpRk>0&&pl.mvpRk<=5?10:0)+(p.tid===G.user?15:0),h,dek,body,quotes,
    facts:[['Out',season?'Season':`${e.wks} wks`],['OVR',p.ovr],['Replacement',bk?`${bk.l} (${bk.ovr})`:'None']],pid:p.id,act:'player',v:p.id});
}

