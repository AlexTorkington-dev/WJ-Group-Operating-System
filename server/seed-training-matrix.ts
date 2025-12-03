import { db } from "./db";
import { trainingCategories, trainingCourses, hrEmployees, employeeTrainingRecords } from "@shared/schema";
import XLSX from 'xlsx';
import path from 'path';
import { eq } from 'drizzle-orm';

function excelSerialToDate(serial: number): Date {
  const excelEpoch = new Date(1899, 11, 30);
  return new Date(excelEpoch.getTime() + serial * 86400000);
}

async function seedTrainingMatrix() {
  console.log("Starting training matrix seed...");

  const filePath = path.join(process.cwd(), 'attached_assets', 'Training_Matrix_1764752547731.xlsx');
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data: (string | number | null)[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });

  const categoryRow = data[5];
  const courseRow = data[6];
  const subHeaderRow = data[7];
  
  const machineTrainingCourses = [
    "Click Press", "Mitek Press", "Noggin Machine", "IBEAMS", "Lam Beams",
    "Chop Saw", "Stromab", "DET", "Notcher", "Panel Saw", "Flues", "Wall Saw", "CNC"
  ];
  
  const coshhItems = ["OSB", "Resin A", "Resin B", "Softwood"];
  const otherCertifications = ["Workplace Transport", "Manual Handling", "FLT Operations"];

  const existingCategories = await db.select().from(trainingCategories);
  if (existingCategories.length > 0) {
    console.log("Training categories already exist. Skipping seed to avoid duplicates.");
    console.log("Existing categories:", existingCategories.map(c => c.name).join(", "));
    return;
  }

  console.log("Creating training categories...");
  const categories = await db.insert(trainingCategories).values([
    { name: "Machine Training", displayOrder: 1 },
    { name: "COSHH", displayOrder: 2 },
    { name: "Other Certifications", displayOrder: 3 },
  ]).returning();

  const machineCategory = categories.find(c => c.name === "Machine Training")!;
  const coshhCategory = categories.find(c => c.name === "COSHH")!;
  const otherCategory = categories.find(c => c.name === "Other Certifications")!;

  console.log("Creating training courses...");
  const allCourses = await db.insert(trainingCourses).values([
    ...machineTrainingCourses.map((name, i) => ({
      categoryId: machineCategory.id,
      name,
      hasTrainingDoc: true,
      hasSsow: true,
      hasRiskAssessment: true,
      displayOrder: i + 1,
    })),
    ...coshhItems.map((name, i) => ({
      categoryId: coshhCategory.id,
      name,
      hasTrainingDoc: true,
      hasSsow: true,
      hasRiskAssessment: true,
      displayOrder: i + 1,
    })),
    ...otherCertifications.map((name, i) => ({
      categoryId: otherCategory.id,
      name,
      hasTrainingDoc: true,
      hasSsow: true,
      hasRiskAssessment: true,
      displayOrder: i + 1,
    })),
  ]).returning();

  console.log(`Created ${allCourses.length} training courses`);

  console.log("Creating employees and training records...");
  
  const employeeData = data.slice(8, 30).filter((row) => row[0] && typeof row[0] === 'string');
  console.log(`Found ${employeeData.length} employees to import`);

  const courseColumnMap = new Map<string, { startCol: number }>();
  let colIndex = 1;
  
  for (const course of machineTrainingCourses) {
    courseColumnMap.set(course, { startCol: colIndex });
    colIndex += 3;
  }
  
  for (const course of coshhItems) {
    courseColumnMap.set(course, { startCol: colIndex });
    colIndex += 3;
  }
  
  for (const course of otherCertifications) {
    courseColumnMap.set(course, { startCol: colIndex });
    colIndex += 3;
  }

  for (const employeeRow of employeeData) {
    const fullName = employeeRow[0] as string;
    
    const [employee] = await db.insert(hrEmployees).values({
      fullName,
      isActive: true,
    }).returning();

    console.log(`Created employee: ${fullName}`);

    for (const course of allCourses) {
      const columnInfo = courseColumnMap.get(course.name);
      if (!columnInfo) continue;

      const trainingDocVal = employeeRow[columnInfo.startCol];
      const ssowVal = employeeRow[columnInfo.startCol + 1];
      const riskAssessmentVal = employeeRow[columnInfo.startCol + 2];

      const parseCell = (val: unknown): { status: string; date: Date | null } => {
        if (val === null || val === undefined || val === "") {
          return { status: "not_required", date: null };
        }
        if (val === "R") {
          return { status: "required", date: null };
        }
        if (typeof val === "number") {
          return { status: "completed", date: excelSerialToDate(val) };
        }
        return { status: "not_required", date: null };
      };

      const trainingDoc = parseCell(trainingDocVal);
      const ssow = parseCell(ssowVal);
      const riskAssessment = parseCell(riskAssessmentVal);

      const hasAnyData = 
        trainingDoc.status !== "not_required" ||
        ssow.status !== "not_required" ||
        riskAssessment.status !== "not_required";

      if (hasAnyData) {
        await db.insert(employeeTrainingRecords).values({
          employeeId: employee.id,
          courseId: course.id,
          trainingDocStatus: trainingDoc.status,
          trainingDocDate: trainingDoc.date,
          ssowStatus: ssow.status,
          ssowDate: ssow.date,
          riskAssessmentStatus: riskAssessment.status,
          riskAssessmentDate: riskAssessment.date,
        });
      }
    }
  }

  const employeeCount = await db.select().from(hrEmployees);
  const recordCount = await db.select().from(employeeTrainingRecords);
  
  console.log(`\nSeed completed!`);
  console.log(`- Categories: ${categories.length}`);
  console.log(`- Courses: ${allCourses.length}`);
  console.log(`- Employees: ${employeeCount.length}`);
  console.log(`- Training Records: ${recordCount.length}`);
}

seedTrainingMatrix()
  .then(() => {
    console.log("Training matrix seed completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Error seeding training matrix:", error);
    process.exit(1);
  });
