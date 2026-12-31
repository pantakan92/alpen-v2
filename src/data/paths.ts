/** Real walking paths between stops, from OpenStreetMap (FOSSGIS foot router), fetched 22 Dec 2026.
 *  walk id → 'from-to' stop index → [metres, encoded polyline]. © OpenStreetMap contributors, ODbL. */
export const PATHS: Record<string, Record<string, [number, string]>> = {
 "bern-night": {
  "0-1": [
   264,
   "_zp}G_vll@Hi@V_BHc@BUJBCN?@HDB@NHLFRJ\\PJD@@HBFD@?\\LNDZ??C?GAEB@D?D?B??c@Da@@M??"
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
   491,
   "ksp}Gqrml@fAPB@B?F@?D???D@PmAQa@GCACTGr@AHCN@@?@?@?BQnCIbA@JAP?LAJCZk@tECP[z@KCCTIb@W~AIh@"
  ],
  "1-3": [
   216,
   "cqp}Gs{ll@@M?G?E@E?EN?fA@Z?N?ZE?VHCHADfA`AKEgA"
  ],
  "0-3": [
   427,
   "_zp}G_vll@Hi@V_BHc@BUJBCN?@HDB@NHLFRJ\\PJD@@HBFD@?\\LNDZ??C?GAEB@D?D?B?B?D?B?@?B?fCQD?B?H@@IfAIH?D?B??G?KAQCw@G@@D"
  ],
  "4-7": [
   447,
   "ipp}Gyqml@A?EAA??D???D@PmAQa@GCACTGr@AHCN@@?@?@?BQnCIbA@JAP?LAJCZk@tECP[z@KCCTIb@W~AIh@"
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
   883,
   "ye~{Gk|_o@@JHlA?FJAPCJCHAP`DJfB@^FfAHlA?FBT@LBRFNz@~BEFBFIZFBFFHPDPLf@XhA@NBLLj@FNFNLf@@BJ`@Np@f@vB^~ADLFVVb@FJVr@l@rBDP`AlDBDD?d@`BA@MJ"
  ],
  "1-2": [
   173,
   "ir}{Ga_~n@LK@APf@DNn@fBd@tATj@GHABCFUCG?"
  ],
  "3-4": [
   620,
   "ir}{Ga_~n@LK@APf@DNn@fBd@tATj@^|@BJhAnCFIFLVr@Xr@HRPd@DJd@xATUFIDIh@oA^f@v@dA@GFFj@j@HVTIVKh@UAECO"
  ]
 },
 "lauterbrunnen": {
  "0-1": [
   457,
   "gil{G{jgo@AU@?GQAOCIXm@TC?R^BNCd@G@Df@DTF`@TFDADFBJ?JAb@STIJEFAH?L?\\BV@rAJTBrAJ@[Dc@@C?AN@NARE"
  ],
  "1-2": [
   444,
   "otk{G{ngo@SDO@OA?@ABEb@AZd@DRAD?\\Al@EH?`@AN?tBNPBPFPJN@L?NCTEFOPULGV?P@HDHJPEXKNOJW@G@OAQAOAE@A"
  ],
  "0-2": [
   788,
   "gil{G{jgo@AU@?GQAOCIXm@TC?R^BNCd@G@Df@DTF`@TFDADFBJ?JAb@STIJEFAH?L?\\BV@rAJTBrAJd@DRAD?\\Al@EH?`@AN?tBNPBPFPJN@L?NCTEFOPULGV?P@HDHJPEXKNOJW@G@OAQAOAE@A"
  ],
  "2-3": [
   198,
   "gck{Gkpgo@A@@D@N@PANAFKVONYJDDF@x@Ah@GFAJCPCNAv@FD?F@"
  ],
  "3-4": [
   876,
   "o}j{Gylgo@??GAE?w@GO@QBKBG@i@Fy@@GAEEQDIKIEQAW?MFQTGNUDOBM?OAQKQGQCuBOO?a@@I?m@D]@E?S@e@EsAKUCsAKWA]CM?I?G@KDUHc@RK@K?GC@EGEa@UUGg@EAEe@FOB_@C?SUBCi@AWZN`@E?HJC"
  ],
  "2-4": [
   809,
   "gck{Gkpgo@A@@D@N@PANAFKVONYJQDIKIEQAW?MFQTGNUDOBM?OAQKQGQCuBOO?a@@I?m@D]@E?S@e@EsAKUCsAKWA]CM?I?G@KDUHc@RK@K?GC@EGEa@UUGg@EAEe@FOB_@C?SUBCi@AWZN`@E?HJC"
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
   647,
   "yne{G}leo@H@b@FH@DDFDDHDFBH@PWEUCWHRJ|CvAVJNH\\TPPl@x@\\h@Z`@VRbAj@ZPPPnAdA\\XFPFp@@L@DFb@HX@B@BTb@HFHLDFk@r@MPKD"
  ],
  "3-1": [
   420,
   "a~d{Gwrdo@??TKDE\\UN@LBLFFA\\O`@]IGUc@ACACIYGc@AEAMGq@GQ]YoAeAQQ[QcAk@WS[a@]i@_@g@"
  ],
  "2-3": [
   105,
   "czd{Gywdo@@HHX@B@BTb@HFHLDFk@r@MPKD"
  ]
 },
 "luzern-town": {
  "0-1": [
   411,
   "atd~G{avq@@HB`AGf@?HAHB@B?AP?N?J?H?J?N?JA?EBA@CB?@A?ABDFBHHxBV`IA@YB{@uB_@c@m@m@"
  ],
  "1-2": [
   233,
   "kxd~Guquq@qBoBEBEBL^FHMHEDA@CB?BFZDTC@F\\HrABTC@MDE@SF@FDT"
  ],
  "2-3": [
   158,
   "q|d~Gmkuq@??Hd@PzANn@Jb@@@RrABTWNJ^"
  ],
  "3-4": [
   158,
   "kzd~G{_uq@K_@VOCUSsAAAKc@Oo@Q{AIe@??"
  ],
  "4-5": [
   1045,
   "q|d~Gmkuq@??Hd@q@Xa@Ri@^]m@a@w@]c@QSOUc@oAEI}@mCUo@Si@a@cAg@kAk@mAGIU[i@q@eAw@EEUMECIEKFCBC@C?E?I?I?C?I?[AU?S@I@GBUHCACACCCCACCBGDGQAECEACCBENABEHGHGFC@AAC?UJMFg@VC@e@TCBSHa@REBSHODQFA@?He@F_@FEk@|@a@Gs@??"
  ],
  "5-6": [
   877,
   "sbf~Guavq@Fr@}@`@Dj@^Gd@G?I@APGNERIDC`@SRIBCd@UBAf@WLGTKB?@@BAFGFIDI@CDOBCJYEGPWRSV[DIDEBC@AB??@DJHGJKHGj@i@x@s@AGCGFE@??@@?@A@?z@s@@A@C?CACBCB?BEBABCBEBE?CD@F?FANKHI?@BHDJ?@BA@?l@hBFV@AFGDCDCFCHEB?fAtDxA`FHSFIJIAE??"
  ],
  "6-7": [
   457,
   "yce~Gw`vq@??@DKHGHIRNl@Zt@NNPJFBbALX?`AIvEa@NAHCJEDIBI?QEwBRAHAHAJA\\E@?HANAF?"
  ]
 },
 "zurich-old": {
  "0-1": [
   616,
   "}kd`H{~bs@??LFENFHB@FBFD@?DBB@@@FB@@B@@@@?@@@@FB??DBDBB@@?F@H?BM@G@G@GpAh@@KHDHBFBPHRHXL\\NB?FDFB@?PHPF@@D@VLB@NFHBHDN{@BS@KDEFEDEp@GL?B??Q?EACACAA?C?I?A?A?K?A@A@A?C?EF?H?@?@?H@D?H?B??c@F?f@@?A@M@I?E@K@?HBH?PMd@g@HALAX?DHD?DATAD?NA"
  ],
  "1-2": [
   223,
   "{pc`Hqbcs@??R?RAD?X?n@@`@E\\E@CXMJGJ?\\CF??Br@AXA^Q?B??@D"
  ],
  "2-3": [
   342,
   "ydc`Hcdcs@AE???C_@PY@?C`@EVKp@M?G@GBS@C@MBBFeA@c@b@A\\A@?X?lABD???Ce@ASMoC"
  ],
  "3-4": [
   144,
   "s}b`Hcpcs@?EAQI]B?BCDC@??E@E@EAAAKAI?CDC?CAA?CSF?EACAKEBKOAA[_@BAJLLNJJDI"
  ],
  "4-5": [
   460,
   "e~b`H{tcs@EHKKMOKMC@CECc@GcAAUUDQDa@D[Bc@JOJUPW\\IHKFQJQF[De@AC?EAe@GIAG@i@JE@E?e@BS?C?Y@E?Q@K?_@BA]AOCS?K"
  ],
  "5-6": [
   740,
   "gsc`Hswcs@?JBR@N@\\U@I@I?M?SCC?WCA?E?i@GE???A?GCEA??GCW?C?m@?Q@UCi@CMCi@MKtAALALAL?Fe@Ko@Ic@GSAe@@YHODGFEHINCACCCACAG@E@C?E@GBC@?F@b@K~BCTCHEDED?FAJ?FADC`@C`@ARKP?BADCD?BDp@Vf@?F?RALUvAACI?CPMG"
  ]
 },
 "bern-east": {
  "0-3": [
   2044,
   "kup}Gsall@@ABP?CAIG@KBEMCQAEAECMAMSoBFIAI?A?A@G?M@GBc@@UDs@BU?CBa@@YDq@?EDk@@WNcAHk@RyA\\LNDZ??C?GAEB@D?AU?S?U@W@W?K?MNoBFu@Fk@Fo@?Q@SBc@?k@@w@BkA?iA?Y?A???A?AAAACAAAAAACAC?AQ?E???E?C?A?C?AAE@m@@]BW?CAMAM@{@@_@?E@o@@QAcBAyBA_A?q@BcAAg@?s@Cs@E{AAI?ISuDYeCc@aDO{@I[AGSwACIDCDCFEDGES?EAU?EAg@@Y@QDaBF_BFG@_@BgADEJyCCEBqADmA?MB[?AAA?ACCIMHMFK@?@@@?EQCIGSK]AEIQEK]?s@?iAAC?{@A}@?_@AYDq@NYJEBq@f@C?SNK_@"
  ],
  "0-1": [
   1171,
   "kup}Gsall@@ABP?CAIG@KBEMCQAEAECMAMSoBFIAI?A?A@G?M@GBc@@UDs@BU?CBa@@YDq@?EDk@@WNcAHk@RyA\\LNDZ??C?GAEB@D?D?B?B?D?B?@??C?E?E?G?E@g@Fm@@G@GBQ@SDe@BY@M@I@QBW@YB[Du@@G?M@W?MBy@@W?U?C?O?M?S?]A[AKAOAQ?S?GAMEI?AAE?CCIAEAE?W?]?G?C@A@KFQBK?I@kB???q@?YR?NAHAVAB?H?LAZ?LA?KHgA?IBeAB@D??KBsA?YA_@AaA?C?G?I?G?G|@Kb@EJSEgA"
  ],
  "1-2": [
   762,
   "yfp}G{lnl@?OEkAOQa@D{@L@HO?G?o@@AU?}@AUCg@Ek@Ca@CWEa@Ca@AMCICSEWE]EUGUCMIc@Ke@COGWGUGSGOGOCIEIEEEECEGIIGGGGKIIEGAEEELwD?A@ED_BCI@]DeACGH{CBEFoA@]^F@MACAA?CAC?A"
  ],
  "2-3": [
   414,
   "gqp}Gc}ol@?A?E?C?E?C@EGAOEMCBQ?IAAACAC?A?C?C?C?A@A@C@ACQEQCIGSK]AEIQEK]?s@?iAAC?{@A}@?_@AYDq@NYJEBq@f@C?SNK_@"
  ],
  "3-4": [
   163,
   "wcq}Gubpl@EMe@y@U]IMKOYg@IOCEGIDE?CACGKQVOXABOV"
  ]
 },
 "allmendhubel": {
  "4-5": [
   105,
   "izd{G_rdo@??JELQj@s@EGIMIGUc@ACACIYAI"
  ],
  "5-6": [
   271,
   "czd{Gywdo@EYAEAMGq@GQ]YoAeAQQ[QcAk@WS[a@]i@_@g@"
  ],
  "6-7": [
   272,
   "oee{Gceeo@MQQQ]UOIWK}CwASKVITBVDAQCIEGEIGEEEIAc@GIA"
  ],
  "4-7": [
   647,
   "izd{G_rdo@??JELQj@s@EGIMIGUc@ACACIYGc@AEAMGq@GQ]YoAeAQQ[QcAk@WS[a@]i@m@y@QQ]UOIWK}CwASKVITBVDAQCIEGEIGEEEIAc@GIA"
  ]
 },
 "gimmelwald": {
  "0-1": [
   471,
   "mfb{Gutdo@ANKBA@A@?B?D@BLZJT@F@HBT@DX`@Z^FHPXLNHFLLEJ?TDZ?VHn@Kt@OECf@CDG?SEE@?HL|@BJRR@B?JM^OKGGQSQWOUo@cAEGW]KMKIAA"
  ],
  "1-2": [
   112,
   "yhb{Gegdo@GESGk@S_AYBNJJHN?HABG???"
  ],
  "2-3": [
   583,
   "qlb{Gggdo@??F?@C?IIOKKCO~@Xj@RRFFD??@@JHJLV\\DFn@bANTPVPRFFNJL_@?KACSSCKM}@?IDARDF?BEBg@NDJu@Io@?WE[?UDKMMIGMOQYGI[_@Ya@AECUAIAGKUM[AC?E?C@A@AJC@O"
  ]
 },
 "iseltwald": {
  "0-1": [
   122,
   "ajb|Gcmro@?Z?X@J@b@BvASNUDGVA@A@KT"
  ],
  "1-2": [
   302,
   "{kb|G}dro@JU@A@AFWYDEwAG}@YEq@e@WQKMGMM_@XUBEDMNKZICOi@uAO_@"
  ],
  "2-3": [
   181,
   "_pb|G_uro@N^h@tABNTHRFF?d@Id@M?d@@v@?\\"
  ]
 },
 "sulwald": {
  "3-4": [
   142,
   "spp{Gw_eo@C?CACGCMAK`@w@@KGBIDYJKBE@OKKAGBYZACACCIGF"
  ]
 },
 "thun": {
  "0-1": [
   435,
   "syj|Ggeqm@y@pAASKOCEGQCOESCQ?CIBGBE@G?cAAMAMEQICCEEEEEEUIEAE@G?C?EDq@WOQQQCGQ]Wi@CEKK]CIAKHOC?FADGLCPC\\Kr@CLET?BA?"
  ],
  "1-2": [
   144,
   "qkk|Gegqm@g@A_@~@CFWd@CEQSORi@rA??"
  ],
  "2-3": [
   150,
   "eqk|Gkaqm@Ob@w@dCMKOLOa@A@ACAB??GD?AA@?@GB??A??@??GD?AA@?@EB?ACB??CBA?A@??"
  ],
  "3-4": [
   185,
   "qvk|G}{pm@@B?ABHGDCBIm@Gs@AMEk@AIPICOKC@WMQc@AG??IG?E??C?OA@GAAGECCEB@"
  ],
  "4-5": [
   456,
   "izk|Gedqm@CABDDB@FF@@A?N?BD?F??HF?b@@LPAVJBBNQH@HDj@BAl@WBNVQFGPUJSFOFMVs@f@aAf@w@FMFHXb@FHXs@Na@Ry@@IBICA?ABO@M[ECAE?"
  ],
  "5-6": [
   426,
   "mmk|Gulqm@D?B@ZD@?F@b@FNB@E?GNBJIH@\\BJJBDVh@P\\BFPPNPp@VDEB?F?DAD@THDDDDDDBBPHLDL@bA@F?DAFCHC?BBPDRBNFPBDJN@Rx@qA"
  ],
  "3-5": [
   336,
   "qvk|G}{pm@??@A@?BC??BC?@DC?A@A?@FE???A@???FC?A@A?@FE??@C@B@AN`@NMLJv@eCNc@h@sANSNYLYXs@Na@Ry@@IBICA?ABO@M[ECAE?"
  ]
 },
 "unterseen": {
  "0-2": [
   731,
   "ou|{Gsn|n@?@k@IUE?????E@K@U@M?E@KGAEEgC_@A?AAACCCACCCCAC?CACACAKQO_@Qc@c@iAc@eASg@IQK[[w@GKGQMYEKEQMs@AGCOG]AKCII]AGEKe@yAEKQe@ISYs@Ws@GMGHiAoCCK_@}@GHABCFUCG?"
  ],
  "0-1": [
   700,
   "ou|{Gsn|n@?@k@IUE????Ch@B@PBCZEAIASCAAg@G{@MEAE?C?C@A@ABIRIPCE][ITa@tACJIVGNCLOf@ABKIi@bBOOCAGAu@MMXUW?BCLAHEHWj@?@k@zAm@q@Y[GEEE??MISQSMAAC?EAEAQbAIZA?YKMGAASG"
  ],
  "1-2": [
   869,
   "ip}{Goa|n@}@[CCAAAE?CNy@DUAEAC?A?G@SHm@?KAA@KD_ALsA@KBI?ADSJSBEh@k@@AJK@EDIN}@BKBMBMBGFMBELQLQFIPSBG@A??dAeAEQKu@AIKu@Im@Ii@?EGg@?EA?IA?A@EACGWKa@AEYgABA`@e@BCl@o@@?j@m@Ys@Ws@GMGHiAoCCK_@}@GHABCFUCG?"
  ],
  "2-3": [
   504,
   "ao}{G{u}n@F?TBBG@CFI^|@BJhAnCFIFLVr@Xr@HRPd@DJd@xATUFIDIh@oA^f@v@dA@GFFj@j@HVTIVKh@UAECO"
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
