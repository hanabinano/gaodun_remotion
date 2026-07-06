import path from 'node:path';
import ExcelJS from 'exceljs';
import {sampleUniversityInput} from '../src/shared/sampleData';
import {ensureDirForFile} from '../src/lib/files';

const main = async () => {
  const outputPath = path.resolve(process.cwd(), 'examples/university.xlsx');
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('baoyan-data');

  worksheet.columns = [
    {header: 'schoolName', key: 'schoolName', width: 22},
    {header: 'shortName', key: 'shortName', width: 12},
    {header: 'year', key: 'year', width: 10},
    {header: 'totalRecommended', key: 'totalRecommended', width: 18},
    {header: 'collegeName', key: 'collegeName', width: 26},
    {header: 'collegeCount', key: 'collegeCount', width: 14},
    {header: 'policyKeywords', key: 'policyKeywords', width: 36},
    {header: 'ctaText', key: 'ctaText', width: 42},
    {header: 'titleText', key: 'titleText', width: 34},
    {header: 'ctaTitleText', key: 'ctaTitleText', width: 28},
    {header: 'footerText', key: 'footerText', width: 30},
    {header: 'scholarshipProject', key: 'scholarshipProject', width: 24},
    {header: 'scholarshipAmount', key: 'scholarshipAmount', width: 20},
    {header: 'ctaPrefix', key: 'ctaPrefix', width: 18},
    {header: 'ctaKeyword', key: 'ctaKeyword', width: 18},
  ];

  const longest = Math.max(
    sampleUniversityInput.collegeList.length,
    sampleUniversityInput.scholarshipList?.length ?? 0,
    sampleUniversityInput.ctaItems?.length ?? 0,
  );

  for (let index = 0; index < longest; index += 1) {
    const college = sampleUniversityInput.collegeList[index];
    const scholarship = sampleUniversityInput.scholarshipList?.[index];
    const ctaItem = sampleUniversityInput.ctaItems?.[index];
    worksheet.addRow({
      schoolName: sampleUniversityInput.schoolName,
      shortName: sampleUniversityInput.shortName,
      year: sampleUniversityInput.year,
      totalRecommended: sampleUniversityInput.totalRecommended,
      collegeName: college?.name,
      collegeCount: college?.count,
      policyKeywords: sampleUniversityInput.policyKeywords.join('，'),
      ctaText: sampleUniversityInput.ctaText,
      titleText: sampleUniversityInput.titleText,
      ctaTitleText: sampleUniversityInput.ctaTitleText,
      footerText: sampleUniversityInput.footerText,
      scholarshipProject: scholarship?.project,
      scholarshipAmount: scholarship?.amount,
      ctaPrefix: ctaItem?.prefix,
      ctaKeyword: ctaItem?.keyword,
    });
  }

  worksheet.getRow(1).font = {bold: true};
  await ensureDirForFile(outputPath);
  await workbook.xlsx.writeFile(outputPath);
  console.log(`示例 Excel 已生成：${outputPath}`);
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
