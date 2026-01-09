import { db } from "../server/db";
import { 
  componentTimberProducts, 
  componentNailPlates, 
  componentMachines, 
  componentTimberLengths 
} from "../shared/schema";
import { sql } from "drizzle-orm";

const timberProducts = [
  { id: "8363522a-1424-4ad0-aa4c-d6b40ee9984c", stockReference: "P216", description: "30 x 20 PSE Timber", costPricePence: 41000, category: "timber", nominalWidth: 20, nominalHeight: 30, actualWidth: 20, actualHeight: 30, useDet: false, isActive: true },
  { id: "04e1b250-c8c5-48ba-928e-ab0482ba8c62", stockReference: "P167", description: "22 x 50 PSE Timber", costPricePence: 39500, category: "timber", nominalWidth: 22, nominalHeight: 50, actualWidth: 20, actualHeight: 46, useDet: false, isActive: true },
  { id: "ffd8bf9b-1e12-400c-b21b-1ca1aac8bb49", stockReference: "P262", description: "25 X 46 Timber", costPricePence: 36000, category: "timber", nominalWidth: 25, nominalHeight: 46, actualWidth: 25, actualHeight: 46, useDet: false, isActive: true },
  { id: "b0da5b92-ce86-4361-ae69-a2475df2c72f", stockReference: "P509", description: "25 x 74 Machined Timber", costPricePence: 35000, category: "timber", nominalWidth: 25, nominalHeight: 74, actualWidth: 25, actualHeight: 74, useDet: false, isActive: true },
  { id: "00ec9af9-d710-492c-98ee-ec51cb3874e0", stockReference: "P306", description: "25 x 95  PSE Timber", costPricePence: 37000, category: "timber", nominalWidth: 25, nominalHeight: 95, actualWidth: 25, actualHeight: 95, useDet: false, isActive: true },
  { id: "8cf8f28b-c6b1-4719-9a0b-2e3b468c1dd5", stockReference: "P219", description: "25 x 100 PSE Timber", costPricePence: 21000, category: "timber", nominalWidth: 25, nominalHeight: 100, actualWidth: 25, actualHeight: 100, useDet: false, isActive: true },
  { id: "a5350e78-1a55-4eaa-86f0-33c86853a094", stockReference: "P220", description: "Timber - 25 x 105 PSE", costPricePence: 25840, category: "timber", nominalWidth: 25, nominalHeight: 105, actualWidth: 25, actualHeight: 105, useDet: false, isActive: true },
  { id: "1ed86c07-0f3f-4d27-a780-e4b7a7b1d753", stockReference: "P318", description: "25 x 125  PSE Timber (25x123) Cut", costPricePence: 34361, category: "timber", nominalWidth: 25, nominalHeight: 125, actualWidth: 25, actualHeight: 123, useDet: false, isActive: true },
  { id: "e75c47e5-7426-40f8-9f35-fc303a1dbbc5", stockReference: "P321", description: "30 x 30 PSE Grooved Timber", costPricePence: 41700, category: "timber", nominalWidth: 30, nominalHeight: 30, actualWidth: 30, actualHeight: 30, useDet: false, isActive: true },
  { id: "038eaea2-c75d-44d3-bb3d-cdce00ff1b61", stockReference: "P326", description: "30 x 46 PSE Timber - 15mm x 15mm Grooved", costPricePence: 53082, category: "timber", nominalWidth: 30, nominalHeight: 46, actualWidth: 30, actualHeight: 46, useDet: false, isActive: true },
  { id: "bf3ea94f-b484-4c52-813a-06d99f98ff5a", stockReference: "P368", description: "Timber - 32 x 50.5 MC Finish", costPricePence: 55691, category: "timber", nominalWidth: 32, nominalHeight: 51, actualWidth: 32, actualHeight: 51, useDet: false, isActive: true },
  { id: "0c234831-9f31-4a8e-969d-bcf339ad38e0", stockReference: "P415", description: "Timber - 35 x 35", costPricePence: 14527, category: "timber", nominalWidth: 35, nominalHeight: 97, actualWidth: 35, actualHeight: 35, useDet: false, isActive: true },
  { id: "d27d45e4-cb50-4730-839d-391045258514", stockReference: "P166", description: "36 x 75 Timber TR26 Graded", costPricePence: 27500, category: "timber", nominalWidth: 36, nominalHeight: 75, actualWidth: 35, actualHeight: 72, useDet: false, isActive: true },
  { id: "56f470cf-1cb0-4e34-8b64-a792cda53396", stockReference: "P223", description: "36 x 87 Timber TR26 Graded", costPricePence: 37930, category: "timber", nominalWidth: 36, nominalHeight: 87, actualWidth: 35, actualHeight: 84, useDet: false, isActive: true },
  { id: "33591958-c276-45b1-829c-372e355e38b1", stockReference: "P412", description: "36 x 100 Timber TR26 Graded", costPricePence: 29500, category: "timber", nominalWidth: 35, nominalHeight: 97, actualWidth: 35, actualHeight: 97, useDet: false, isActive: true },
  { id: "78a68732-46c7-4aae-8a17-8890090e19e1", stockReference: "P307", description: "35 x 122 PSE Timber", costPricePence: 32600, category: "timber", nominalWidth: 35, nominalHeight: 122, actualWidth: 35, actualHeight: 122, useDet: false, isActive: true },
  { id: "1b352a9f-6415-4c03-9a2a-0ef3ef98abfb", stockReference: "P169", description: "36 x 150 TR26 Timber Graded", costPricePence: 24500, category: "timber", nominalWidth: 36, nominalHeight: 150, actualWidth: 35, actualHeight: 147, useDet: false, isActive: true },
  { id: "42dd4d1f-9712-4ade-bb23-6f81280c1eb0", stockReference: "P395", description: "36 x 38 PSE Timber", costPricePence: 1950, category: "timber", nominalWidth: 36, nominalHeight: 38, actualWidth: 36, actualHeight: 38, useDet: false, isActive: true },
  { id: "2763f7ad-408c-4f7b-93ef-43f08dd8b4f1", stockReference: "P403", description: "Timber - 40 x 40", costPricePence: 43500, category: "timber", nominalWidth: 40, nominalHeight: 40, actualWidth: 40, actualHeight: 40, useDet: false, isActive: true },
  { id: "786ebca4-a788-4ebb-906b-817efc0234c4", stockReference: "P364", description: "Timber - 47x100 (41x90 Fin)", costPricePence: 22000, category: "timber", nominalWidth: 41, nominalHeight: 90, actualWidth: 41, actualHeight: 90, useDet: false, isActive: true },
  { id: "d8811f60-eaa5-441a-9ffe-1c083108557f", stockReference: "P369", description: "Timber - 41 x 135 MC Finish", costPricePence: 67048, category: "timber", nominalWidth: 41, nominalHeight: 135, actualWidth: 41, actualHeight: 135, useDet: false, isActive: true },
  { id: "166eb598-34d9-4b1b-bc90-b6121355ba67", stockReference: "P392", description: "Timber - 41 x 200", costPricePence: 4474, category: "timber", nominalWidth: 41, nominalHeight: 200, actualWidth: 41, actualHeight: 200, useDet: false, isActive: true },
  { id: "0562f7a0-17e8-4c96-96a0-136c19067336", stockReference: "P365", description: "Timber - 41 x 205 MC Finish", costPricePence: 55934, category: "timber", nominalWidth: 41, nominalHeight: 205, actualWidth: 41, actualHeight: 205, useDet: false, isActive: true },
  { id: "85125f22-5b7f-4ae6-9412-28aa645625c2", stockReference: "P394", description: "Timber - 41 x 225", costPricePence: 28725, category: "timber", nominalWidth: 41, nominalHeight: 225, actualWidth: 41, actualHeight: 225, useDet: false, isActive: true },
  { id: "66ba9390-85a5-40db-980e-3db12baeffe3", stockReference: "P168", description: "44 x 44 PSE Timber", costPricePence: 37698, category: "timber", nominalWidth: 44, nominalHeight: 44, actualWidth: 44, actualHeight: 44, useDet: false, isActive: true },
  { id: "cf690c11-0904-4a22-9295-f9b31b81adb7", stockReference: "P222", description: "47 x 175 (finish 46.5 x 172) TR26", costPricePence: 33034, category: "timber", nominalWidth: 47, nominalHeight: 175, actualWidth: 45, actualHeight: 170, useDet: false, isActive: true },
  { id: "a9ddf378-eeea-4c6a-abb6-6efe4bb45335", stockReference: "P357", description: "Laminated Beam - 1metre (45mmx452mm)", costPricePence: 0, category: "timber", nominalWidth: 45, nominalHeight: 452, actualWidth: 45, actualHeight: 452, useDet: false, isActive: true },
  { id: "2f95b708-49cf-48dc-a8b0-3729226fb1ea", stockReference: "P410", description: "47 x 75 (46 x 72) TR26 Timber", costPricePence: 40851, category: "timber", nominalWidth: 46, nominalHeight: 72, actualWidth: 46, actualHeight: 72, useDet: false, isActive: true },
  { id: "ea399ff3-2e94-43a7-b314-fcd9803a148c", stockReference: "P409", description: "47 x 150 (46 x 147) TR26 Timber", costPricePence: 29500, category: "timber", nominalWidth: 46, nominalHeight: 147, actualWidth: 46, actualHeight: 147, useDet: false, isActive: true },
  { id: "3c692187-3231-4d1d-9772-433cb671bd19", stockReference: "P224", description: "47 x 195 timber TR26 Graded", costPricePence: 50746, category: "timber", nominalWidth: 47, nominalHeight: 195, actualWidth: 47, actualHeight: 195, useDet: false, isActive: true },
  { id: "893b323a-f6f6-4345-8cde-257da5a8c0b4", stockReference: "P370", description: "Timber - 50x200", costPricePence: 56000, category: "timber", nominalWidth: 50, nominalHeight: 200, actualWidth: 50, actualHeight: 200, useDet: false, isActive: true },
  { id: "93a38db6-8d2a-43bb-9bed-035a15d044c5", stockReference: "P393", description: "Timber - 50 x 225", costPricePence: 25400, category: "timber", nominalWidth: 50, nominalHeight: 225, actualWidth: 50, actualHeight: 225, useDet: false, isActive: true },
  { id: "d13e5281-8d54-4964-a51a-1a07462079aa", stockReference: "P366", description: "Timber - 100 x 173 MC Finish", costPricePence: 58922, category: "timber", nominalWidth: 100, nominalHeight: 173, actualWidth: 100, actualHeight: 173, useDet: false, isActive: true },
  { id: "632328cc-f541-4bad-9cd3-67973f77dcd3", stockReference: "P367", description: "Timber - 100 x 225 MC Finish", costPricePence: 44934, category: "timber", nominalWidth: 100, nominalHeight: 225, actualWidth: 100, actualHeight: 225, useDet: false, isActive: true },
];

const nailPlates = [
  { id: "ef556b97-f9e9-470b-87e8-b9ac4091327f", stockReference: "P445", description: "ITW 101x100 Nail Plate 240/box", plateSize: "101 X 100", width: 101, costPricePence: 1544, boxQuantity: 240, isActive: true },
  { id: "317cb6c0-d883-4615-86de-b780c2c9c725", stockReference: "P446", description: "ITW 101x129 Nail Plate 180/box", plateSize: "101 X 129", width: 101, costPricePence: 1991, boxQuantity: 180, isActive: true },
  { id: "9d970ade-6c1a-4330-ab85-9d7f155c2e14", stockReference: "P4", description: "GN20 101x143 Nail Plate 170/box", plateSize: "101 X 143", width: 101, costPricePence: 2207, boxQuantity: 170, isActive: true },
  { id: "330f1dbb-3ae8-4f3c-aafa-3801b43365a0", stockReference: "P447", description: "ITW 101x157 Nail Plate 162/box", plateSize: "101 X 157", width: 101, costPricePence: 2423, boxQuantity: 162, isActive: true },
  { id: "30ed38ec-a18d-499c-8c46-9be6f4ac35d6", stockReference: "P2", description: "GN20 101x186 Nail Plate 116/Box", plateSize: "101 X 186", width: 101, costPricePence: 2871, boxQuantity: 116, isActive: true },
  { id: "82c41545-8b3f-47d9-afbb-a6213c5a6cf8", stockReference: "P448", description: "ITW 101x200 Nail Plate 120/box", plateSize: "101 X 200", width: 101, costPricePence: 3087, boxQuantity: 120, isActive: true },
  { id: "4d21d70e-28ab-4af1-b731-c38c17862140", stockReference: "P449", description: "ITW 101x257 Nail Plate 90/box", plateSize: "101 X 257", width: 101, costPricePence: 3967, boxQuantity: 90, isActive: true },
  { id: "dff4e3ed-dc22-4fe1-a72c-92c9b8ddc3d4", stockReference: "P453", description: "ITW 101x343 Nail Plate 54/box", plateSize: "101 X 343", width: 101, costPricePence: 5294, boxQuantity: 54, isActive: true },
  { id: "a913cf78-7a64-4a20-99e5-f635d1d21b3b", stockReference: "P348", description: "Wolf 1010 Nail Plate 108x100 270/box", plateSize: "108 X 100", width: 108, costPricePence: 1651, boxQuantity: 270, isActive: true },
  { id: "7fac49b3-49c2-4d38-9430-acb96caf458b", stockReference: "P349", description: "Wolf 1015 Nail Plate 108x150 186/box", plateSize: "108 X 150", width: 108, costPricePence: 2476, boxQuantity: 186, isActive: true },
  { id: "54dc3d62-f8ce-4561-a331-dbe48781a5de", stockReference: "P397", description: "Wolf 1020 Nail Plate 108x200 140/box", plateSize: "108 X 200", width: 108, costPricePence: 3301, boxQuantity: 140, isActive: true },
  { id: "6ac5852a-e4da-4cfd-9b57-a47d2a12fdcf", stockReference: "NewNP1", description: "Wolf 1212 Nail Plate 120 x 125 (202/box)", plateSize: "120 X 125", width: 120, costPricePence: 2292, boxQuantity: 202, isActive: true },
  { id: "69785908-2ac7-4ee0-9bd2-ee70dabf9073", stockReference: "P350", description: "Wolf 1215 Nail Plate 120x150 168/box", plateSize: "120 X 150", width: 120, costPricePence: 2751, boxQuantity: 168, isActive: true },
  { id: "ff23e0fa-e115-400f-8bd2-f1d77ade3d63", stockReference: "P413", description: "Wolf 1220 Nail Plate 120 x 200 126/box", plateSize: "120 X 200", width: 120, costPricePence: 3668, boxQuantity: 126, isActive: true },
  { id: "78b61d7e-9328-4c07-8db1-d53f68971ac9", stockReference: "P408", description: "Wolf WS200 125 x 600", plateSize: "125 X 600", width: 125, costPricePence: 11460, isActive: true },
  { id: "29a4b762-f4a5-415f-b016-31153958761c", stockReference: "P450", description: "ITW 126x100 Nail Plate 200/box", plateSize: "126 X 100", width: 126, costPricePence: 1926, boxQuantity: 200, isActive: true },
  { id: "5274fc10-55bd-4553-9826-23fb5602d807", stockReference: "P456", description: "ITW 126x129 Nail Plate 54/box", plateSize: "126 X 129", width: 126, costPricePence: 2484, boxQuantity: 54, isActive: true },
  { id: "cfdc7dea-cc76-42d7-b4e9-451f1a2cb082", stockReference: "P451", description: "ITW 126x157 Nail Plate 128/box", plateSize: "126 X 157", width: 126, costPricePence: 3023, boxQuantity: 128, isActive: true },
  { id: "93c08587-6bca-430d-82d9-fa0f2b904bb8", stockReference: "P458", description: "ITW 126x200 Nail Plate 80/box", plateSize: "126 x 100", width: 126, costPricePence: 1926, boxQuantity: 80, isActive: true },
  { id: "fdea31bd-b2bb-4885-b2ba-bb8d7dd1eb3e", stockReference: "P351", description: "Wolf 1415 Nail Plate 144x150 140/box", plateSize: "144 X 150", width: 144, costPricePence: 3301, boxQuantity: 140, isActive: true },
  { id: "861c4906-88f9-40e8-b4a5-aef46978a51a", stockReference: "P411", description: "Wolf 1420 Nail Plate 144 x 200 98/box", plateSize: "144 X 200", width: 144, costPricePence: 4401, boxQuantity: 98, isActive: true },
  { id: "6ce893d5-f89a-4f08-9c6a-e0b862ab12db", stockReference: "P452", description: "ITW 151x157 Nail Plate 108/box", plateSize: "151 X 157", width: 151, costPricePence: 3623, boxQuantity: 108, isActive: true },
  { id: "0348b7f3-cde7-42ab-b2d7-3cf6a189bd88", stockReference: "P459", description: "ITW 151x257 Nail Plate 54/box", plateSize: "151 x 257", width: 151, costPricePence: 5930, boxQuantity: 54, isActive: true },
  { id: "4f763c9b-40d2-4581-aa42-6f4734ee5d47", stockReference: "P352", description: "Wolf 1615 Nail Plate 168x150 120/box", plateSize: "168 X 150", width: 168, costPricePence: 3851, boxQuantity: 120, isActive: true },
  { id: "6a89a65f-2f46-4b4e-b681-9efeb38ae178", stockReference: "P400", description: "Wolf 1620 Nail Plate 168x200 90/box", plateSize: "168 X 200", width: 168, costPricePence: 5135, boxQuantity: 90, isActive: true },
  { id: "31aba3c1-a62f-4c47-9833-b3b33f252a65", stockReference: "P359", description: "Wolf 1625 Nail Plate 168x250 72/box", plateSize: "168 X 250", width: 168, costPricePence: 6418, boxQuantity: 72, isActive: true },
  { id: "6ef0b86e-86b9-499e-93e9-c8661937d2cf", stockReference: "P460", description: "ITW 177x286 Nail Plate 48/box", plateSize: "177 x 286", width: 177, costPricePence: 7736, boxQuantity: 48, isActive: true },
  { id: "8e1e9c65-0ce9-4a2c-9ee7-48c1f1c6cb6d", stockReference: "P358", description: "Wolf 212 Nail Plate 24x125 600/box", plateSize: "24 X 125", width: 24, costPricePence: 459, boxQuantity: 600, isActive: true },
  { id: "4d206eb4-a801-4590-a4b9-307db9831b3d", stockReference: "P5", description: "Wolf 207 Nail Plate 25x75 1200/box", plateSize: "24 X 75", width: 24, costPricePence: 276, boxQuantity: 1200, isActive: true },
  { id: "b8a6c47f-d564-49bb-9a50-718dbb2d0f24", stockReference: "P340", description: "Wolf 310 Nail Plate 36x100 600/box", plateSize: "36 X 100", width: 36, costPricePence: 551, boxQuantity: 600, isActive: true },
  { id: "fae94663-440c-46c2-b9b0-2f923ab0a261", stockReference: "P436", description: "ITW 38x86 Nail Plate 600/box", plateSize: "38 X 86", width: 38, costPricePence: 500, boxQuantity: 600, isActive: true },
  { id: "d1673b07-3d5d-40b2-969e-3ff2d3780576", stockReference: "P341", description: "Wolf 410 Nail Plate 48x100 400/box", plateSize: "48 X 100", width: 48, costPricePence: 734, boxQuantity: 400, isActive: true },
  { id: "9347a90e-f9a6-4f36-b628-59fce6587f34", stockReference: "P6", description: "Wolf 412 Nail Plate 48x125 320/box", plateSize: "48 X 125", width: 48, costPricePence: 917, boxQuantity: 320, isActive: true },
  { id: "b4a6334e-a9d6-434b-b0eb-de1434aee171", stockReference: "P438", description: "ITW 50x100 Nail Plate 312/box", plateSize: "50 X 100", width: 50, costPricePence: 764, boxQuantity: 312, isActive: true },
  { id: "1f03740a-306c-4161-9525-bb165d96d7b1", stockReference: "P221", description: "GN20 50 x 114 Nail Plate 300/box", plateSize: "50 X 114", width: 50, costPricePence: 871, boxQuantity: 300, isActive: true },
  { id: "c4cd76cd-180f-40bb-a260-9814533fd568", stockReference: "P439", description: "ITW 50x129 Nail Plate 250/box", plateSize: "50 X 129", width: 50, costPricePence: 986, boxQuantity: 250, isActive: true },
  { id: "fd2c5f70-0364-4f32-bdd8-9bc9370ef71f", stockReference: "P437", description: "ITW 50x86 Nail Plate 402/box", plateSize: "50 X 86", width: 50, costPricePence: 658, boxQuantity: 402, isActive: true },
  { id: "cc267ac8-6251-4c9f-a9f4-7a7bb11087f3", stockReference: "P342", description: "Wolf 610 Nail Plate 60x100 420/box", plateSize: "60 X 100", width: 60, costPricePence: 917, boxQuantity: 420, isActive: true },
  { id: "73de45ef-8fd4-4c4c-9f98-9f5de86b16c9", stockReference: "P343", description: "Wolf 620 Nail Plate 60x200 252/box", plateSize: "60 X 200", width: 60, costPricePence: 1834, boxQuantity: 252, isActive: true },
  { id: "496bd063-5c20-47ce-ad99-20da6be4446a", stockReference: "NewNP4", description: "Wolf 0612 Nail Plate 60 x 125 (400/box)", plateSize: "60 x 125", width: 60, costPricePence: 1146, boxQuantity: 400, isActive: true },
  { id: "5d4560dc-8a59-4dd9-9d19-1b67101ea7cd", stockReference: "NewNP5", description: "Wolf 0615 Nail Plate 60 x 150 (336/Box)", plateSize: "60 x 150", width: 60, costPricePence: 1500, boxQuantity: 336, isActive: true },
  { id: "884f424d-35a2-4ba6-a673-34a0d87eefd6", stockReference: "P440", description: "ITW 63x229 Nail Plate 180/box", plateSize: "63 X 229", width: 63, costPricePence: 2205, boxQuantity: 180, isActive: true },
  { id: "5f53cc68-154f-43b0-9a68-780bc9e8d3fc", stockReference: "P344", description: "Wolf 715 Nail Plate 72x150 280/box", plateSize: "72 X 150", width: 72, costPricePence: 1651, boxQuantity: 280, isActive: true },
  { id: "af6d4cf7-afa2-4025-b7ad-f73be47e5892", stockReference: "NewNP3", description: "Wolf 0710 Nail Plate 72 x 100 (328/box)", plateSize: "72 x 100", width: 72, costPricePence: 1101, boxQuantity: 328, isActive: true },
  { id: "a814e730-9e02-4a0d-80ed-ad1448dc8901", stockReference: "P441", description: "ITW 76x100 Nail Plate 200/box", plateSize: "76 X 100", width: 76, costPricePence: 1162, boxQuantity: 200, isActive: true },
  { id: "243594ed-cbfa-4d1a-b532-58166b29a6e6", stockReference: "P442", description: "ITW 76x129 Nail Plate 256/box", plateSize: "76 X 129", width: 76, costPricePence: 1499, boxQuantity: 256, isActive: true },
  { id: "082f046e-b4d7-4565-8eda-41fb8bf355e4", stockReference: "P3", description: "GN20 76x157 Nail Plate 196/box", plateSize: "76 X 157", width: 76, costPricePence: 1824, boxQuantity: 196, isActive: true },
  { id: "8eaedc57-a521-462f-ac3a-45b085cc1dbd", stockReference: "P215", description: "GN20 76 x171 Nail Plate (192/box)", plateSize: "76 X 171", width: 76, costPricePence: 1986, boxQuantity: 192, isActive: true },
  { id: "e081ffbc-ad20-4c6b-9700-aed64829f18d", stockReference: "P443", description: "ITW 76x200 Nail Plate 162/box", plateSize: "76 X 200", width: 76, costPricePence: 2323, boxQuantity: 162, isActive: true },
  { id: "85164fef-eff5-4e42-88cd-928dc6eccd27", stockReference: "P214", description: "GN20 76 x 229 Nail Plate (132/box)", plateSize: "76 X 229", width: 76, costPricePence: 2660, boxQuantity: 132, isActive: true },
  { id: "675b2709-3230-4955-9409-04c80a925f35", stockReference: "P444", description: "ITW 76x343 Nail Plate 96/box", plateSize: "76 X 343", width: 76, costPricePence: 3984, boxQuantity: 96, isActive: true },
  { id: "7c6109f6-28af-4652-9f37-45b2d4d5dd81", stockReference: "P457", description: "ITW 76x229 Nail Plate 54/box", plateSize: "76 X229", width: 76, costPricePence: 2660, boxQuantity: 54, isActive: true },
  { id: "eb0d1ef4-8fb3-4c5c-bd35-eacceb4f9167", stockReference: "P345", description: "Wolf 810 Nail Plate 84x100 300/box", plateSize: "84 X 100", width: 84, costPricePence: 1284, boxQuantity: 300, isActive: true },
  { id: "0f04e8a8-09ba-4d28-a3a5-454e220251e7", stockReference: "NewNP2", description: "Wolf 0812 Nail Plate 84 x 125 (286/box)", plateSize: "84 X 125", width: 84, costPricePence: 1605, boxQuantity: 286, isActive: true },
  { id: "167f9fad-d6eb-4c9c-9e7e-ca88a8f9091e", stockReference: "P414", description: "Wolf 0815 Nail Plate 84 x 150 240/box", plateSize: "84 X 150", width: 84, costPricePence: 1926, boxQuantity: 240, isActive: true },
  { id: "a5bd8bef-a804-491d-8073-d232d8f0af4d", stockReference: "P346", description: "Wolf 820 Nail Plate 84x200 180/box", plateSize: "84 X 200", width: 84, costPricePence: 2568, boxQuantity: 180, isActive: true },
  { id: "24fee976-4e82-4305-b677-70c7adfe2e79", stockReference: "P1", description: "Wolf 0825 Nail Plate 84 x 250 142/box", plateSize: "84 X 250", width: 84, costPricePence: 3209, boxQuantity: 142, isActive: true },
  { id: "a7771e23-59a1-4992-8434-87ae8a3392ae", stockReference: "P347", description: "Wolf 830 Nail Plate 84x300 120/box", plateSize: "84 X 300", width: 84, costPricePence: 3851, boxQuantity: 120, isActive: true },
  { id: "cfeafb20-7a48-4c05-b2b0-94f4543bcfd4", stockReference: "P353", description: "Wolf R0930 Nail Plate 90 x300 88/box", plateSize: "90 X 300", width: 90, costPricePence: 4126, boxQuantity: 88, isActive: true },
];

const machines = [
  { id: "981cb30a-1061-4a67-8a34-0698be394a61", name: "Chopsaw 1", description: "15 Seconds to cut one part on chopsaw", operationTimeSeconds: 15, costPerMinutePence: 30, setupTimeMinutes: 1, triggerCondition: "Is Tigerstop required, if yes then No", calculationMethod: "No of parts x Operation Time", sortOrder: 1, isActive: true },
  { id: "079d6881-2635-49d3-9f7a-995551d67680", name: "Tigerstop", description: "Takes 30 seconds to cut 6 pieces of timber into 12 parts, enough space for 105mm x 200mm = 21,000mm2", operationTimeSeconds: 30, costPerMinutePence: 30, setupTimeMinutes: 1, triggerCondition: "Is DET Required? If Yes, then Yes", calculationMethod: "30 seconds /( 21,000 mm2 /Cross Sectional surface area of timber) = time/part.\nTime per part x no of parts = machine time\neg. 30/(21,000/(36x75) = 7) = 4.3 seconds\n4.3secs x 5parts = 22 seconds", sortOrder: 2, isActive: true },
  { id: "49bf8d84-97f1-409f-86c1-03231cb0e7cd", name: "DET", description: "it takes 36 seconds to Carry out a track revolution. If you then consider  how many a man can carry, worked on 210mm space per arm. Divided this by timber thickness. To get to time required per truss.", operationTimeSeconds: 36, costPerMinutePence: 30, setupTimeMinutes: 40, triggerCondition: "is any of the following True? Spar Length greater than 2300mm, Max nominal width of timber greater than 75mm.\nIf So then No.", calculationMethod: "36 seconds /(210mm / Timber Thickness) = time/part\ntime/part x no of parts = machine time\ne.g 36/(210/36)= 6 seconds\n6 seconds x 5parts = 30", sortOrder: 3, isActive: true },
  { id: "92a3aa5f-a8d2-4fb6-8f9e-66eb95b9f874", name: "Panel Saw", description: "14 seconds for one process, this could be 2, 3 or 4 spars depending on thickness.", operationTimeSeconds: 14, costPerMinutePence: 30, setupTimeMinutes: 5, triggerCondition: "Are the Trusses Mitred? If so Yes", calculationMethod: "14 seconds / (80mm/ timber thickness = parts at a time) = time per part\ntime per part x no of parts\n14/(80/36 = 2) = 7 seconds\n2 x 7 =14\n", sortOrder: 4, isActive: true },
  { id: "b463b848-b713-4fe9-b8b0-6cb73bdfc4ae", name: "Notcher", description: "this is based on 252 spars with 4 notches per hour= 1008/60=6seconds", operationTimeSeconds: 6, costPerMinutePence: 30, setupTimeMinutes: 1, triggerCondition: "are the trusses Notched, if So then Yes", calculationMethod: "no of notches x time per notch", sortOrder: 5, isActive: true },
  { id: "d152f957-b2df-46da-837b-ae78069663d3", name: "Jigsaw/Morticer", description: "13 seconds per spar/notch", operationTimeSeconds: 13, costPerMinutePence: 30, setupTimeMinutes: 2, triggerCondition: "are there any Non Standard Notches? If so then Yes.", calculationMethod: "No of parts x Operation Time", sortOrder: 6, isActive: true },
  { id: "3119bd95-0e31-4c7b-b97b-b4d2140dae3b", name: "Pillar Drill", description: "14 Seconds Per Drill/Hole", operationTimeSeconds: 14, costPerMinutePence: 30, setupTimeMinutes: 1, triggerCondition: "are any holes required? If Yes then Yes.", calculationMethod: "No of parts x Operation Time", sortOrder: 7, isActive: true },
];

const timberLengths = [
  { id: "2dc01ea1-917f-4902-95fa-320c2653e413", lengthMm: 1800, lengthMetres: 1.8 },
  { id: "2d3f8ced-f676-419e-adee-e993e597fa13", lengthMm: 2100, lengthMetres: 2.1 },
  { id: "e8699888-e29e-4603-baf0-b81174816a9e", lengthMm: 2400, lengthMetres: 2.4 },
  { id: "6f334edd-0ebe-4d75-8315-bac5943fcc30", lengthMm: 2700, lengthMetres: 2.7 },
  { id: "14cf7a36-cfb4-457f-beee-905d8599bdda", lengthMm: 3000, lengthMetres: 3.0 },
  { id: "254150cc-0f6f-4502-83cc-7566fd19a8ce", lengthMm: 3300, lengthMetres: 3.3 },
  { id: "0bdc2c01-692e-4fa6-b111-b26188470f9e", lengthMm: 3600, lengthMetres: 3.6 },
  { id: "69d1e452-a434-45de-8e3b-9c46652979c7", lengthMm: 3900, lengthMetres: 3.9 },
  { id: "50bc2312-adf7-4e09-bce6-d387c1e65739", lengthMm: 4200, lengthMetres: 4.2 },
  { id: "311fcf85-007f-402e-9828-6d89c5789324", lengthMm: 4500, lengthMetres: 4.5 },
  { id: "44c838df-d78a-4e99-b1ae-483704ed6710", lengthMm: 4800, lengthMetres: 4.8 },
  { id: "da161f5c-9d2b-43ba-991c-46c3c7e3fe39", lengthMm: 5100, lengthMetres: 5.1 },
  { id: "a328ac4f-d424-455e-b868-ab6ad15ddc5e", lengthMm: 5400, lengthMetres: 5.4 },
  { id: "95073c97-52cd-4da8-9ee2-eedafb12fdfd", lengthMm: 5700, lengthMetres: 5.7 },
  { id: "28bfaf76-4c1a-429b-aee1-deb2f9bbc12c", lengthMm: 6000, lengthMetres: 6.0 },
];

async function seedProductionComponents() {
  console.log("Starting production components seed...");
  
  try {
    console.log("\n1. Seeding timber lengths...");
    for (const length of timberLengths) {
      await db.insert(componentTimberLengths)
        .values(length)
        .onConflictDoNothing({ target: componentTimberLengths.id });
    }
    console.log(`   Inserted ${timberLengths.length} timber lengths`);

    console.log("\n2. Seeding timber products...");
    for (const product of timberProducts) {
      await db.insert(componentTimberProducts)
        .values(product)
        .onConflictDoNothing({ target: componentTimberProducts.id });
    }
    console.log(`   Inserted ${timberProducts.length} timber products`);

    console.log("\n3. Seeding nail plates...");
    for (const plate of nailPlates) {
      await db.insert(componentNailPlates)
        .values(plate)
        .onConflictDoNothing({ target: componentNailPlates.id });
    }
    console.log(`   Inserted ${nailPlates.length} nail plates`);

    console.log("\n4. Seeding machines...");
    for (const machine of machines) {
      await db.insert(componentMachines)
        .values(machine)
        .onConflictDoNothing({ target: componentMachines.id });
    }
    console.log(`   Inserted ${machines.length} machines`);

    const timberCount = await db.select({ count: sql<number>`count(*)` }).from(componentTimberProducts);
    const nailPlateCount = await db.select({ count: sql<number>`count(*)` }).from(componentNailPlates);
    const machineCount = await db.select({ count: sql<number>`count(*)` }).from(componentMachines);
    const lengthCount = await db.select({ count: sql<number>`count(*)` }).from(componentTimberLengths);

    console.log("\n=== Seed Complete ===");
    console.log(`Timber Products: ${timberCount[0].count}`);
    console.log(`Nail Plates: ${nailPlateCount[0].count}`);
    console.log(`Machines: ${machineCount[0].count}`);
    console.log(`Timber Lengths: ${lengthCount[0].count}`);

  } catch (error) {
    console.error("Error seeding production components:", error);
    throw error;
  }
}

seedProductionComponents()
  .then(() => {
    console.log("\nProduction seed completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Production seed failed:", error);
    process.exit(1);
  });
