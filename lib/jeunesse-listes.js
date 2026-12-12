// Listes choisies à la main pour Jeunesse FR. Fichier fabriqué par outils/fabriquer-listes.mjs : modifier là-bas.
// Séries sans classification utilisable, vérifiées à la main : { id: âge }
const SURS = {"140":10,"4403":0,"5065":7,"6080":7,"6162":0,"9690":7,"13246":0,"13781":7,"14525":0,"14710":7,"15886":0,"17546":7,"21144":0,"41421":0,"49289":7,"57662":0,"64418":7,"65136":0,"65141":7,"65392":7,"65902":0,"65984":0,"66610":10,"66762":7,"71557":0,"73945":7,"74125":7,"79655":0,"79888":0,"82140":7,"83892":0,"84044":0,"84324":0,"84328":0,"90039":7,"91955":0,"96851":7,"98824":7,"101652":7,"102082":7,"102725":0,"103933":0,"104410":7,"118368":0,"121720":0,"123591":0,"133058":0,"136697":0,"251360":0};
// Films classés tous publics mais trop durs avant cet âge : { id: âge }
const DURS = {"129":7,"3933":7,"9297":7,"9479":7,"10957":7,"11704":7,"11837":10,"14836":7,"62214":7,"77174":7,"170687":7,"313297":7};
// n nom, s séries, c sagas, f films, a plus petit âge (7, 10, 12, 16) où il y a quelque chose à montrer, i image
const HEROS = [
  {"n":"Pat’ Patrouille","s":[57532],"c":[893731],"f":[],"a":7,"i":"/7OrV2aAH5Yp7hA9zCCvUloLvZtl.jpg"},
  {"n":"Bluey","s":[82728,256953],"c":[],"f":[],"a":7,"i":"/tWdNZ3xuFBhJ2ZoQ9vShNGHTb85.jpg"},
  {"n":"Peppa Pig","s":[12225,222995],"c":[],"f":[],"a":7,"i":"/r9QAxAW2KGQaVnEOxXKJuZ6RSJe.jpg"},
  {"n":"Miraculous","s":[65334],"c":[1241422],"f":[],"a":10,"i":"/lH22EnM0ofC7GsVGU8dAA2RXV1c.jpg"},
  {"n":"Pyjamasques","s":[65417,224022],"c":[],"f":[],"a":7,"i":"/kwxcf1Rxhd1jusTvIptSYEjl2NA.jpg"},
  {"n":"Mickey","s":[3934,127633,232869],"c":[],"f":[],"a":7,"i":"/89BPrKS6BoktBPTfWcHMQrFNo8s.jpg"},
  {"n":"Spidey","s":[127635],"c":[],"f":[],"a":7,"i":"/7CvmnHAVxhDbYE7jPp0PbKunqqs.jpg"},
  {"n":"Gabby","s":[111474],"c":[],"f":[],"a":7,"i":"/qR4tS0urUUaFh6mlRhVUkDZGN5j.jpg"},
  {"n":"Masha et Michka","s":[46080],"c":[],"f":[],"a":7,"i":"/mZmxNM7XMMT1QroznAQWmRf7duP.jpg"},
  {"n":"Dora","s":[79],"c":[],"f":[],"a":7,"i":"/4EvgShbukpyeLBu0BKYNCyQi27y.jpg"},
  {"n":"Bob l’éponge","s":[387],"c":[275402],"f":[],"a":10,"i":"/f3f5OzzYd8m3zN47DAjKs0sbx00.jpg"},
  {"n":"Pokémon","s":[60572,220150],"c":[34055],"f":[],"a":10,"i":"/yYpQV25I7XB6S0POJOScPjxYWV5.jpg"},
  {"n":"Totally Spies","s":[2808],"c":[],"f":[],"a":10,"i":"/gbmN2y9Dqm6XKEev1kd8GkGLLn.jpg"},
  {"n":"Oggy","s":[2777],"c":[],"f":[],"a":10,"i":"/fVO7r9tAnauny8DAqbetlQ1tVtu.jpg"},
  {"n":"Les Sisters","s":[74974],"c":[],"f":[],"a":7,"i":"/fHJPcxywxIDcHR9Q5x8bFOSSNl3.jpg"},
  {"n":"Scooby-Doo","s":[926,652],"c":[],"f":[],"a":10,"i":"/tZq2fV8nmbVcjB7jEAh9Trog0P7.jpg"},
  {"n":"Les Schtroumpfs","s":[123591,5687],"c":[134897,125577],"f":[],"a":7,"i":"/znf5Z1LSFYFOsRGClXwclqIhf83.jpg"},
  {"n":"Grizzy","s":[74415],"c":[],"f":[],"a":10,"i":"/b2egfASudQeAoTzObV8XAj5Grw0.jpg"},
  {"n":"Winnie l’ourson","s":[2005],"c":[],"f":[250480,51162,16394],"a":7,"i":"/pFRX1VUIm0j7a9VI1lQke9tOMZY.jpg"},
  {"n":"Paddington","s":[96650],"c":[488924],"f":[],"a":7,"i":"/r4ymAKfEBtz6bXRf7e12Xn0RZFe.jpg"},
  {"n":"Ninjago","s":[212989,38693],"c":[],"f":[],"a":10,"i":"/4vubgrPvqDKNFP1kNvHpd3do9hd.jpg"},
  {"n":"Alvin","s":[64572],"c":[167613],"f":[],"a":10,"i":"/uWBqLLeEY8rxJEw8U4CDUv1OLmC.jpg"},
  {"n":"Shaun le mouton","s":[3902],"c":[899158],"f":[],"a":10,"i":"/onwny8s0VTTN7te9TJnItgvyWHy.jpg"},
  {"n":"My Little Pony","s":[33765],"c":[],"f":[],"a":7,"i":"/gOyIKp7adMCzFrYjc5rxmt2PNhi.jpg"},
];
const SAGAS = [
  {"n":"Toy Story","c":10194,"a":7,"i":"/hApclyB9NEZEQujAVajzi5iWE4a.jpg"},
  {"n":"La Reine des neiges","c":386382,"a":7,"i":"/s3vdRkK7KZFUDC8HEJo2GRKyVhW.jpg"},
  {"n":"Cars","c":87118,"a":7,"i":"/A8DqaTGwZ8iCEjWMNRsZumzfKLw.jpg"},
  {"n":"Moi, moche et méchant","c":86066,"a":7,"i":"/37xamYKRUGCRux532lKcZdVGYuR.jpg"},
  {"n":"Les Minions","c":544669,"a":7,"i":"/62Qe28oi9PaK3P2ljDYUDTGAyST.jpg"},
  {"n":"Shrek","c":2150,"a":7,"i":"/lhsd1zCsq5UquvcNalmhuddV3tI.jpg"},
  {"n":"Dragons","c":89137,"a":7,"i":"/mvcfPkOvgDJG2lEAxTz0NKqoQLo.jpg"},
  {"n":"L’Âge de glace","c":8354,"a":7,"i":"/2aMEn3wawIXva2xFFlQ2NClLEeW.jpg"},
  {"n":"Madagascar","c":14740,"a":7,"i":"/lzTIAbvMeGWB7PUrmBZXulGA28M.jpg"},
  {"n":"Kung Fu Panda","c":77816,"a":7,"i":"/2nbtv33hEk2CTnuMhTGZgsFdi3K.jpg"},
  {"n":"Vaiana","c":1241984,"a":7,"i":"/7rgHEYy23gAmxTyxivGXBTBikA1.jpg"},
  {"n":"Le Roi lion","c":94032,"a":7,"i":"/A9IEaj9cPAwEgFnTmteB70oxgJY.jpg"},
  {"n":"Vice-Versa","c":1022790,"a":7,"i":"/7hYG0v6BEErqqwnU7vWJjWgYJJp.jpg"},
  {"n":"Les Indestructibles","c":468222,"a":7,"i":"/6oi6V1O9MJRNnfV8E9JMntmFqBD.jpg"},
  {"n":"Nemo et Dory","c":137697,"a":7,"i":"/yzqaKAhglTrkeOfuIXYYArf0WnA.jpg"},
  {"n":"Monstres & Cie","c":137696,"a":7,"i":"/x4Mq7gDRhbqDjw4SkemLvd1yzF3.jpg"},
  {"n":"Zootopie","c":1084247,"a":7,"i":"/uYQHCOzdCZTK1Q99KIekQqf7ESM.jpg"},
  {"n":"Super Mario","c":1434561,"a":7,"i":"/mCF47RnRN8alhxCmFJzJRoEEPIe.jpg"},
  {"n":"Sonic","c":720879,"a":10,"i":"/gn1rdDig7jFPpR8tu3vIXm82E9z.jpg"},
  {"n":"Comme des bêtes","c":427084,"a":7,"i":"/fAibj0DIT8gk5jQtsEor66QKCsR.jpg"},
  {"n":"Tous en scène","c":544670,"a":7,"i":"/z9ft5HYHzWcasR6SGcgeluxTznB.jpg"},
  {"n":"Les Trolls","c":489724,"a":7,"i":"/xtgonS6wcxK5RfnWWohYZF3mhjM.jpg"},
  {"n":"Baby Boss","c":519457,"a":7,"i":"/yb45SupYbuT9hPG8Z8XEVFQOBuE.jpg"},
  {"n":"Les Croods","c":464577,"a":7,"i":"/8MjzBahFKCuQbwytpPPds7qboQa.jpg"},
  {"n":"Hôtel Transylvanie","c":185103,"a":7,"i":"/5MJt6g7k9gADQH4xHn5mOEMa3Vr.jpg"},
  {"n":"Les Mondes de Ralph","c":404825,"a":7,"i":"/8eow0LLABdSYBPIge9TOQgINfT9.jpg"},
  {"n":"Kirikou","c":338416,"a":7,"i":"/hU0zpfe1KYBejhxI3DoEO2zQ3CX.jpg"},
  {"n":"Astérix (dessins animés)","c":94039,"a":7,"i":"/vJH09M0PoZVdeMGnNzaeFAcsQV8.jpg"},
  {"n":"Le Petit Nicolas","c":303872,"a":7,"i":"/jUi2ofYc02NnfL5B5ipLhQeTOe4.jpg"},
  {"n":"Arthur et les Minimoys","c":85817,"a":7,"i":"/thlPz3RDvOkoXHLiG2aZ2xbgRhf.jpg"},
  {"n":"Maman, j’ai raté l’avion","c":9888,"a":10,"i":"/tpmfRWL1ecFxFOOeqvp6hDf41ac.jpg"},
  {"n":"Harry Potter","c":1241,"a":10,"i":"/kmEsQL2vOTA0jnM28fXS45Ky8kX.jpg"},
];
// Mode tout-petits : rien d'autre que ces titres
const PETITS = {"series":[57532,82728,12225,65417,3934,46080,63775,57060,136697,13246,71557,84508,5200,4403,79888,69926,41421,121720,2437,37472,71026,61194,74280,33793,1458,3218,61740,19889,153941,10938,2304,111474,74623,69501,40050,46262,79,127635,9262,2005,96650,118368,6162,65984],"movie":[8392,12429,28118,81684,250480,16394,51162,675445,374251,126319,681985,570701,779611,152581,494603,453191,655424,912802,422803,10112]};

module.exports = { SURS, DURS, HEROS, SAGAS, PETITS };
