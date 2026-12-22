/** Real walking paths between stops, from OpenStreetMap (FOSSGIS foot router), fetched 22 Dec 2026.
 *  walk id → 'from-to' stop index → [metres, encoded polyline]. © OpenStreetMap contributors, ODbL. */
export const PATHS: Record<string, Record<string, [number, string]>> = {
 "gruyeres": {
  "0-1": [
   152,
   "ibi{G{zej@?DAF?Fc@EOAOCi@MKCA?GCICMIEEIIGIGMACAECIEICIAK?KAG"
  ],
  "1-2": [
   102,
   "}hi{Ge_fj@?AAECKCGEEEIGEY{@???A?E?GAG?CAG?EACAEACCECEACACACAC??E?C?EGA?A?"
  ],
  "2-3": [
   125,
   "cli{Goefj@??A?CBQTAECECKEICIAEEI?CCG?EAECECKACWk@a@aAEDEE"
  ],
  "3-4": [
   120,
   "mpi{Gmkfj@DDDEe@gAEKAEOg@GAC?CACEEOAIAMAG?E?E?C@I?M?G"
  ],
  "4-5": [
   464,
   "}ri{Gyrfj@?????F?LAH?B?D?D@F@L@HDNBDB@B?F@Nf@@DDJd@fA`@`AVj@@BBJBD@D?DBF?BDH@DBHDHBJBD@D@DBDBB@DJPBD??BBDDB@DBD@D@D@@?@AXz@@L@J@D?D@D@D@BDFDFBD@@BBBHDHBH@D@BFLFHHHDDLHHBFB@?JBh@LNBN@b@D?G@G?E"
  ],
  "1-4": [
   312,
   "}hi{Gg_fj@AECKCGEEEIGEY{@A@A?EAEAEAECCAEECC??CEKQAECCCEAEAECECKEICIAEEI?CCG?EAECECKACWk@a@aAe@gAEKAEOg@GAC?CACEEOAIAMAG?E?E?C@I?M?G"
  ],
  "4-2": [
   228,
   "}ri{Gyrfj@?????F?LAH?B?D?D@F@L@HDNBDB@B?F@Nf@@DDJd@fA`@`AVj@@BBJBD@D?DBF?BDH@DBHDHBJBD@DPUBC@?"
  ]
 },
 "bern-night": {
  "0-1": [
   486,
   "cyp}Gcbll@FBRPRR@B@B@DDb@HCCSCY@CAKCKAEEY?M?IAMACCW@IGE@M@QBU?CDm@DMDULmBLuBJ@Dk@@WNcAHk@RyA\\LNDZ??C?GAEB@D?D?B??c@Da@@M"
  ],
  "1-2": [
   87,
   "cqp}Gs{ll@????ALE`@?b@B?D?B?@?B?jAI"
  ],
  "2-3": [
   142,
   "knp}Giyll@z@GD?B?H@@IfAIH?D?B??G?KAQCw@G@@D"
  ],
  "3-4": [
   399,
   "iip}Gy|ll@AEFAHAB?Ci@?E?I@KBKBK@E@E@K?E?M?]?{A?oAK?M??@eA@?CC}BAu@CgAG?G?AO?A?AAAAAC?C?]?SAa@??GAMEI?AAEC?EAC?GAC?"
  ],
  "4-5": [
   225,
   "ipp}Gyqml@B?F@B?D@B??CCIAEAE?W?]?G?C@A@KFQBK?I@kB???q@?Y?qA@a@?gAAY"
  ],
  "5-6": [
   281,
   "eop}Gubnl@@X?fAA`@?pAC?M??JMAC?g@CQAKAAbA?R?NAJ?J?L?LCFEF?DCAAAGh@Er@APGAAB?B?BF@H@"
  ],
  "6-7": [
   809,
   "ksp}Gqrml@fAPB@B?F@?D???D@PB?B@@@@@@@@B@@?@?@???@?X?hACjAAv@?j@Cb@AR?PGn@Gj@Gt@OnB?L?JAVAV?T?R@TE?CA@D?F?B[?OE]MSxAIj@ObAAVEj@KAMtBMlBETELEl@?BCTAPALFDAHBV@B@L?H?LDX@DBJ@JABBXBRIBEc@AEACACSSSQGC"
  ],
  "1-3": [
   216,
   "cqp}Gs{ll@@M?G?E@E?EN?fA@Z?N?ZE?VHCHADfA`AKEgA"
  ],
  "3-0": [
   657,
   "iip}Gy|ll@AEFABv@@P?J?F?N?DOBAA?A?AA??AA?M@i@DI@?DAlG@J@bA?B?F?H?L@BDfC?B?B??EFGHG@EFKN?@KNGBK^c@TUBYCo@Pa@LMKW?g@HI@[LOD@HA??D??KBIB@B@FEFDCFj@DJBRIBEc@AEACACSSSQGC"
  ],
  "0-4": [
   765,
   "cyp}Gcbll@FBRPRR@B@B@DDb@HCCSCY@CAKCKAEEY?M?IAMACCW@IGE@M@QBU?CDm@DMDULmBLuBJ@Dk@@WNcAHk@RyA\\LNDZ??C?GAEB@D?AU?S?U@W@W?K?MNoBFu@Fk@Fo@?Q@SBc@?k@@w@BkA?iA?Y?A???A?AAAACAAAAAACAC?AQ?E???E@?D@@?"
  ]
 },
 "zermatt-village-pm": {
  "0-1": [
   413,
   "u~{wGgqhn@i@nC@?ENMl@?NCN@@HDpAx@`@T`B|@LFvAl@LD\\kBlAdANF"
  ],
  "1-2": [
   221,
   "cr{wGedhn@OGmAeABI\\aA@Et@mADKFK@CVMXOl@YLE"
  ],
  "2-3": [
   268,
   "in{wGmnhn@HC`@EHAHA?LBd@@^BLBHFFFBDB`@l@Nb@Th@Hl@P`@Rj@BEDCFEBE?EB?B@??@B@D@FB?FA@?@??@?@?B?@@??@@@?@ABABC@?@?@?@@@?@"
  ],
  "2-4": [
   321,
   "in{wGmnhn@HC`@EHAHAd@N`DpANJz@l@fAlAR_@BERVBEEESWOX"
  ],
  "3-4": [
   118,
   "{e{wGobhn@?@@@@?@A@C@CBA@A@AB@D?HDFMHM@EBEhAuBJW"
  ],
  "4-0": [
   779,
   "ga{wGihhn@KViAtBCDADILGLCFGLCHEJCLCLCRIfAC\\E?_@COCMC{@OEAa@Ie@KKEGEGEOOMQMIIGKGEAGCYK{A_@iAa@MEwAm@MGaB}@a@UqAy@IEAABO?OLm@DOA?h@oC"
  ]
 },
 "riedweg": {
  "1-2": [
   233,
   "_r{wGydin@???KD{@JwC?K?EACAAMGOGOGUKQc@IQCQEc@G]EQEEIKIQEO"
  ],
  "2-3": [
   849,
   "iv{wGetin@DNHPHJDDDPF\\Db@BPHPPb@KEKKUb@A@?VD~BuA~G?@@L?D@Z?DdACR@JDFFFDDFBJFPDPHf@eELI@G?QJUPEDMJKRMXQb@Sj@I\\Kl@c@jBKj@S|AALBRMh@KGYQ"
  ],
  "0-1": [
   657,
   "ga{wGihhn@NYBGN_@LYVg@Pc@JUT_@@ATa@Dc@?c@CSGSMWMMqA{@_BeAUOq@c@KGGEEESMg@[Wm@EECCICS?WHkBRG?ECEGe@aAACAE@I@I@GDM@G?E?G?ECCCCEEOGQEECCCCGCCAGAGAG"
  ],
  "0-3": [
   720,
   "ga{wGihhn@KViAtBCDADILGLCFGLCHEJCLCLCRIfAC\\E?_@COCMC{@OEAa@Ie@KKEGEGEOOMQMIIGKGEAGCYK{A_@iAa@MEwAm@MGaB}@a@UqAy@BRMh@KGYQ"
  ]
 },
 "eguisheim": {
  "0-1": [
   143,
   "uffdHgprk@SfECN?@SnAI`@XN"
  ],
  "1-2": [
   231,
   "qgfdHkerk@YOHa@RoA?ABOBBl@x@hA|AR\\H\\@d@?l@?d@"
  ],
  "2-3": [
   402,
   "mbfdHm_rk@?e@?m@Ae@I]S]iA}Am@y@CCCN?@SnAI`@U~@KZQh@GRGLQ^KXEd@C\\gB_@"
  ],
  "3-4": [
   88,
   "_ofdHu}qk@??fB^B]RB?ED?"
  ],
  "4-5": [
   261,
   "yjfdHu}qk@E??DSCDe@JYP_@FMFSPi@J[T_AHa@RoA?ABORgE"
  ],
  "1-4": [
   148,
   "qgfdHkerk@YOU~@KZQh@GRGLQ^KXEd@RB?ED?"
  ],
  "4-2": [
   349,
   "yjfdHu}qk@E??DSCDe@JYP_@FMFSPi@J[T_AHa@RoA?ABOBBl@x@hA|AR\\H\\@d@?l@?d@"
  ]
 },
 "colmar": {
  "0-1": [
   259,
   "eeldHi|{k@?HAPEbB?l@ECaC}@CAyBqAOOJc@H["
  ],
  "1-2": [
   204,
   "mmldHa~{k@FSBKDMGEEYG}@CkA?mAAICgAIi@Kk@Qm@CF"
  ],
  "2-3": [
   21,
   "goldHum|k@?@O^EJ"
  ],
  "3-4": [
   224,
   "}oldHgl|k@c@hAsAoCu@~@GJg@n@ICQBq@C"
  ],
  "4-5": [
   149,
   "iyldHuj|k@C?B?CXETQ^DHKTCb@kBpASQ"
  ],
  "5-6": [
   160,
   "o~ldHad|k@EC??QGEACA_@KEkAGAg@C??c@l@EFg@lA"
  ],
  "6-7": [
   123,
   "ydmdHkc|k@@DAEGLU`@GLINCHEH?R@hA?Tq@O"
  ],
  "7-8": [
   638,
   "chmdHe}{k@p@N@`BB?L??IB??AL@?GH@?FTBABj@XBKFBBBABFBl@RDBA^BDBVBHj@EFAz@Wp@O\\Id@OZOjCyEb@h@n@n@d@Zl@b@Rq@Jc@H["
  ],
  "10-11": [
   681,
   "_qldHwb{k@r@r@DDLJTLlEhELL@BHHAD?B?D@B@B@BAJCHy@jEc@bCGRCJCL?DADi@nCFFVNbAz@VRLH@Z?\\BPHPKj@EPVNF@LH@@DBOl@DBLHDBHL"
  ],
  "8-11": [
   1009,
   "mmldHa~{k@IZKb@Sp@\\XBDD^@^?VCXOx@AFQpAEp@AtA?D?LL|H@f@ITTLlEhELL@BHHAD?B?D@B@B@BAJCHy@jEc@bCGRCJCL?DADi@nCFFVNbAz@VRLH@Z?\\BPHPKj@EPVNF@LH@@DBOl@DBLHDBHL"
  ],
  "5-7": [
   266,
   "u~ldHed|k@QGEACA_@KAJK\\Ml@EJERMb@Qj@SD[MUQm@c@EH?R@hA?Tq@O"
  ],
  "8-9": [
   383,
   "mmldHa~{k@IZKb@iAaAs@{@qAyA[i@We@u@wABU\\y@ICQBq@C@G?QAE_@@]K?C?B"
  ],
  "9-10": [
   667,
   "g{ldH_l|k@APG?SA~@hBDHb@j@Pd@O\\y@pCSv@A|A?B?N?NAxABfBCtAA`@C^^H?bA?JB?@@B@@B@D?DADADj@h@BBBBB@B?BCBCFHVVh@d@NNDHbCdC"
  ]
 },
 "kandersteg": {
  "0-1": [
   410,
   "gdxzGyiym@B@@K?G@CAS@CLBRFFB@QBIBMFWFMDOz@aJDm@D_@?G?GCEA?W?YAM@{@D?IAI?O@_AF{@LI@C"
  ],
  "1-2": [
   906,
   "wbxzGeazm@ABMHGz@A~@?N}@Hu@FU@O?K?W?E?K??k@Aw@]}HAYEgBAsB?wAA]C[AWIi@AU?U@SHeBLkBJsB\\kCi@m@w@{@[]SSCKUw@MDC?QHOaA"
  ],
  "0-2": [
   1037,
   "gdxzGyiym@B@@K?G@CAS@CICMEI?AFk@QCA?CFm@?GCE?E?EBu@@O?MAIIc@Ie@?G?K@m@?o@C]CSG]CKEa@K?g@?C??K?IE?K??k@Aw@]}HAYEgBAsB?wAA]C[AWIi@AU?U@SHeBLkBJsB\\kCi@m@w@{@[]SSCKUw@MDC?QHOaA"
  ]
 },
 "oeschinensee": {
  "1-2": [
   1507,
   "}lyzGii~m@S}@p@[FEXUDEBEBG?M?I?_@Eo@Em@Gq@Ck@E[Me@U[EOEuA?S@QBSDUJe@FSFSLWJQHSF[B[D]Jk@p@mCFUFUHSJQHQJSHSHQJMLODIDKFWFODKHIX[JMJMVa@JMJOJIHGPKDCJGHIHKJKt@cAFKFKDMTiA@M?MAIAKKa@AG?G?I@Gt@cCCG?KDSLc@H]F[Jk@B_@DY@W?U?QAO?WBUD]JWF]@M?MC_@?W?OCMAGKSAG?ITy@PUJSHIHIJELGDCFIDERSLIHMNUBC@AB?@?FMDM?M@O?]?UB[DYGIACAE@K?K?IAGKYCICMAKCGCGS]KMGMEOGWCE"
  ],
  "2-3": [
   317,
   "qsxzGqman@BDFVDNFLJLR\\BFBF@JBLBHJX@F?H?JAJ@D@BFHFSFUPq@Fa@@O@S?}BAc@?O@Q?W@S@]?K?IAGCECECEMO"
  ],
  "3-1": [
   1597,
   "woxzGmuan@LNBDBDBD@F?H?JA\\AR?VAP?N@b@?|BARANG`@Qp@GTGREXCZ?T?\\AN?LELGLA?C?A@CBOTILMHSREDGHEBMFKDIHIHKRQTUx@?H@FJR@FBL?N?VB^?LALG\\KVE\\CT?V@N?P?TAVEXC^Kj@GZI\\Mb@ER?JBFu@bCAF?H?F@FJ`@@J@H?LALUhAELGJGJu@bAKJIJIHKFEBQJIFKHKNKLW`@KLKLYZIHEJGNGVEJEHMNKLIPIRKRIPKPIRGTGTq@lCKj@E\\CZGZIRKPMVGRGRKd@ETCRAP?RDtADNTZLd@DZBj@Fp@Dl@Dn@?^?H?LCFCDEDYTGDq@ZR|@"
  ]
 },
 "blausee": {
  "3-5": [
   265,
   "_k_{G_|wm@????i@KKgAIg@E[CK??MWAe@AGWYYCIEEKCQGu@GWSUGc@AS?Y?QEGSI"
  ],
  "0-1": [
   144,
   "}v_{Gcuxm@LEBDTp@DNL\\@DL^DLHVFNL^Nb@DLDJDB"
  ],
  "1-2": [
   150,
   "ir_{Gelxm@RHDF?P?X@RFb@RTFVFt@BPDJHDXBVX"
  ],
  "2-3": [
   115,
   "{m_{Gicxm@??@F@d@LVBJDZHf@JfAh@J"
  ]
 },
 "grindelwald": {
  "0-1": [
   305,
   "ijq{Gkz_p@NoC@KEAH{ACKAMAIAK?MJsB@KLkAFc@FUFQBEj@oA@A@?FG@A@AB@B?D@?GBO"
  ],
  "1-2": [
   492,
   "weq{Gsp`p@??Fa@DORgA@I\\gBP}@DYBQ@S@Q?WAY?WCc@Aa@y@KGCECCECGAGCk@C_@K}@AIEc@IQYmCAq@K{@e@FCGEe@QB"
  ],
  "2-3": [
   393,
   "_jq{Gqqap@PCDd@BFd@GJz@@p@XlCHPDb@@HJ|@B^Bj@AJ@Lc@BINA@?DAFABSRA@?BADAV?B@@@LCz@EfAd@F@?@@?J"
  ],
  "1-3": [
   138,
   "weq{Gsp`p@??Fa@DORgA@Is@]CCCEAIC_AA[?CAC?J"
  ],
  "3-4": [
   442,
   "yfq{Gay`p@?K@B?B@ZB~@@HBDBBr@\\AHSfAENCAAAMl@INGFA?A@k@nACDGPGTGb@MjAAJKrB?L@J@H@LBJIzAD@AJOnC"
  ]
 },
 "kleine-scheidegg": {
  "0-1": [
   262,
   "cti{Gizqo@b@tABH?A@@??BFHGCI@?IU@AOe@DC?KCQ?MAS?S@Q@]ULGBK@M?QVEHEFIg@KsACa@"
  ],
  "1-2": [
   103,
   "qvi{Gy`ro@B`@JrAHf@GPUb@L^"
  ],
  "2-3": [
   240,
   "gvi{Geyqo@??M_@Tc@FQDGDIPWL?JAFCTMA\\AP?R@R?LBP?JEBNd@A@HTA?BHIFCG??AA?@CIc@uA"
  ]
 },
 "wengen": {
  "0-1": [
   175,
   "ipm{Gk`jo@a@WAAKG?CKY?CQNM_@AECEQNCGe@mAWPi@\\GE"
  ],
  "1-2": [
   293,
   "qwm{Ggdjo@??FDANNtAg@N_@D]?y@KWEMlE@HBLYTYTC@LLFV"
  ],
  "2-3": [
   293,
   "}}m{G}vio@GWMMBAXUXUCMAILmEVDx@J\\?^Ef@OOuA@OGE"
  ],
  "0-2": [
   330,
   "ipm{Gk`jo@a@WAAYjAIVAFGHOPUVQTe@N_ABILC@{@ZYNYTG?QUIQYTYTC@LLFV"
  ]
 },
 "interlaken": {
  "0-1": [
   569,
   "ye~{Gk|_o@@JHlA?FJAPCJCHAP`DJfB@^FfAHlA?FBT@LBRFNz@~Bd@jAJb@j@xBB?@?JBVFB?^PNHLLBDDF@BBFDHHXDHBD@B@JPCDADA@P"
  ],
  "1-2": [
   558,
   "aw}{G}x~n@AQE@E@QB@DBN?BBL@FRtAFb@@F@N@DBLDPIFEDCDU^BDHNGHCHEFGLFJVr@l@rBDP`AlDBDD?d@`BPf@DNn@fBd@tATj@GHABCFUCG?"
  ],
  "2-3": [
   392,
   "ao}{G{u}n@F?TBBG@CFI^|@BJhAnCFIFLVr@Xr@k@l@A?m@n@CBa@d@C@XfA@DJ`@FV@BAD?@H@@??DFf@b@A"
  ],
  "2-0": [
   1034,
   "ao}{G{u}n@F?TBBG@CFIUk@e@uAo@gBEOQg@e@aBE?CEaAmDEQm@sBWs@GKWc@GWEM_@_Bg@wBOq@Ka@ACMg@GOGOMk@CMAOYiAMg@EQIQGGGCH[CGDG{@_CGOCSAMCU?GImAGgAA_@KgBQaDI@KBQBK@?GImAAK"
  ],
  "3-4": [
   345,
   "ci}{G{a}n@c@@Gg@?E@AdCs@^M@JF\\DAXS@?@D@B\\h@DKd@Sr@Y`@QTIVKh@UAEEY"
  ],
  "4-2": [
   508,
   "g||{G{g}n@DX@Di@TWJUHIWk@k@GGAFw@eA_@g@i@nAEHGHUTe@yAEKQe@ISYs@Ws@GMGHiAoCCK_@}@GHABCFUCG?"
  ],
  "0-4": [
   1485,
   "ye~{Gk|_o@@JHlA?FJAPCJCHAP`DJfB@^FfAHlA?FBT@LBRFNz@~BEFBFIZFBFFHPDPLf@XhA@NBLLj@FNFNLf@@BJ`@Np@f@vB^~ADLFVVb@FJVr@l@rBDP`AlDBDD?d@`BPf@DNn@fBd@tATj@^|@BJhAnCFIFLVr@Xr@HRPd@DJd@xATUFIDIh@oA^f@v@dA@GFFj@j@HVTIVKh@UAEEY"
  ]
 },
 "lauterbrunnen": {
  "0-1": [
   478,
   "wfl{G}ogo@KB?Ia@D[O@VBh@TC?R^BNCd@G@Df@DTF`@TFDADFBJ?JAb@STIJEFAH?L?\\BV@rAJTBrAJ@[Dc@@C?AN@NARE"
  ],
  "1-2": [
   444,
   "otk{G{ngo@SDO@OA?@ABEb@AZd@DRAD?\\Al@EH?`@AN?tBNPBPFPJN@L?NCTEFOPULGV?P@HDHJPEXKNOJW@G@OAQAOAE@A"
  ],
  "2-3": [
   713,
   "gck{Gkpgo@A@@D@N@PANAFKVONYJQDIKIEQAW?MFQTGNUDOBM?OAQKQGQCuBOO?a@@I?m@D]@E?S@e@EsAKUCsAKWA]CM?I?G@KDUHc@RK@K?GCEAIEYMWGYCy@BK@Cb@AJ"
  ],
  "0-2": [
   809,
   "wfl{G}ogo@KB?Ia@D[O@VBh@TC?R^BNCd@G@Df@DTF`@TFDADFBJ?JAb@STIJEFAH?L?\\BV@rAJTBrAJd@DRAD?\\Al@EH?`@AN?tBNPBPFPJN@L?NCTEFOPULGV?P@HDHJPEXKNOJW@G@OAQAOAE@A"
  ]
 },
 "murren": {
  "0-1": [
   272,
   "yne{G}leo@H@b@FH@DDFDDHDFBH@PWEUCWHRJ|CvAVJNH\\TPPLP"
  ],
  "1-2": [
   271,
   "oee{Gceeo@^f@\\h@Z`@VRbAj@ZPPPnAdA\\XFPFp@@L@DDX"
  ],
  "0-3": [
   692,
   "yne{G}leo@H@b@FH@DDFDDHDFBH@PWEUCWHRJ|CvAVJNH\\TPPl@x@\\h@Z`@VRbAj@ZPPPnAdA\\XFPFp@@L@DFb@HX@B@BTb@HFa@\\]NG@MGMCOA]TEDUJ"
  ],
  "3-1": [
   420,
   "a~d{Gwrdo@??TKDE\\UN@LBLFFA\\O`@]IGUc@ACACIYGc@AEAMGq@GQ]YoAeAQQ[QcAk@WS[a@]i@_@g@"
  ],
  "2-3": [
   150,
   "czd{Gywdo@@HHX@B@BTb@HFa@\\]NG@MGMCOA]TEDUJ"
  ]
 },
 "luzern-nye": {
  "0-1": [
   411,
   "atd~G{avq@@HB`AGf@?HAHB@B?AP?N?J?H?J?N?JA?EBA@CB?@A?ABDFBHHxBV`IA@YB{@uB_@c@m@m@"
  ],
  "1-2": [
   233,
   "kxd~Guquq@qBoBEBEBL^FHMHEDA@CB?BFZDTC@F\\HrABTC@MDE@SF@FDT"
  ],
  "4-5": [
   484,
   "yce~Gw`vq@????@DKHGHIRNl@Zt@NNPJFBbALX?`AIvEa@NAHCJEDIBI?QEwBRAHAAQ???SAUAQAS?UAI?c@?U@K"
  ],
  "1-3": [
   144,
   "kxd~Guquq@qBoBEBEBL^FHBD\\vA"
  ],
  "3-2": [
   107,
   "qzd~Gupuq@HZJn@UJ[FC@BTC@MDE@SF@FDT"
  ],
  "3-4": [
   334,
   "qzd~Gupuq@]wACEGIM_@GSQHe@PEIIs@@SEg@?II?E@?BI??AAQ?I?C?IAO?GcAMGCQKOO[u@Om@HSFIJIAE"
  ]
 },
 "rigi": {
  "0-1": [
   102,
   "gne~Gocxr@?T@VCA@L?JD`@MDKBmAF"
  ],
  "1-2": [
   392,
   "iqe~Gu_xr@??lAGJCLEEa@?KAMECA?C?AECMAEAIAQAC?AA?AAA@A@A@EHGPIXK^MVDTCJ@ZAB@L[NKFKFAECCEOACAACCIEAACAGICGACACACOw@AE?C?CSQm@m@[w@Oe@"
  ],
  "0-2": [
   329,
   "gne~Gocxr@?T@VCAECA?C?AECMAEAIAQAC?AA?AAA@A@A@EHGPIXK^MVDTCJ@ZAB@L[NKFKFAECCEOACAACCIEAACAGICGACACACOw@AE?C?CSQm@m@[w@Oe@"
  ]
 },
 "gornergrat": {
  "0-1": [
   191,
   "_btwGk}nn@JUFUDSBo@CSCICEEECc@?MFMGG?ACCCEJO?M?S?EGq@KACESMCHQX"
  ],
  "1-2": [
   113,
   "uctwGugon@PYBIEEAA?CE@CAAEK{AAMCI?G?G?Q?M?I@I@M"
  ],
  "2-4": [
   266,
   "adtwGqoon@ALAH?H?L?P?F?FBH@LJzA@DB@DA?B@@DDRLBDJ@Fp@?D?R?LKNBDBB?@FFGL?LBb@DDBDBHBRCn@ERGTKT"
  ]
 },
 "zermatt-transfer": {
  "0-1": [
   158,
   "ya|wGmhhn@XPJFLi@CSIEAABO?OLm@DOA?h@oC"
  ]
 }
}
