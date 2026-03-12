/**
 * Compliance Agent - License and Dependency Compliance Checking
 * 合规性检查代理 - 许可证和依赖项合规性检查
 * 
 * This agent checks for license compliance, dependency security, and generates compliance reports
 * 该代理检查许可证合规性、依赖项安全性并生成合规报告
 */

interface DependencyInfo {
  name: string;
  version: string;
  license?: string;
  isDirect: boolean;
  vulnerabilities?: Vulnerability[];
}

interface Vulnerability {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  cve?: string;
  cvss?: number;
  fixedIn?: string;
}

interface LicenseCompliance {
  packageName: string;
  license: string;
  isCompatible: boolean;
  riskLevel: 'high' | 'medium' | 'low';
  reason: string;
  reasonEn: string;
}

interface ComplianceReport {
  timestamp: string;
  projectId: number;
  totalDependencies: number;
  compliantDependencies: number;
  licenseIssues: LicenseCompliance[];
  securityVulnerabilities: Vulnerability[];
  overallStatus: 'pass' | 'warning' | 'fail';
  recommendations: string[];
}

class ComplianceAgent {
  private gitlabApiUrl: string;
  private gitlabToken: string;
  private projectLicense: string;

  // License compatibility matrix
  // 许可证兼容性矩阵
  private licenseCompatibility: Record<string, string[]> = {
    'MIT': ['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC'],
    'Apache-2.0': ['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'LGPL-2.1', 'LGPL-3.0'],
    'GPL-3.0': ['GPL-3.0', 'LGPL-3.0', 'AGPL-3.0'],
    'BSD-3-Clause': ['MIT', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC'],
    'ISC': ['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause']
  };

  // Licenses that require special attention
  // 需要特别注意的许可证
  private restrictiveLicenses = [
    'GPL-3.0',
    'AGPL-3.0',
    'LGPL-3.0',
    'CC-BY-NC',
    'CC-BY-NC-SA',
    'Proprietary',
    'Commercial'
  ];

  constructor(gitlabApiUrl: string, gitlabToken: string, projectLicense: string = 'MIT') {
    this.gitlabApiUrl = gitlabApiUrl;
    this.gitlabToken = gitlabToken;
    this.projectLicense = projectLicense;
  }

  /**
   * Run full compliance check
   * 运行完整的合规性检查
   * @param projectId - GitLab project ID
   * @returns Compliance report
   */
  async runComplianceCheck(projectId: number): Promise<ComplianceReport> {
    console.log(`Running compliance check for project ${projectId}...`);
    console.log(`正在为项目 ${projectId} 运行合规性检查...`);

    // Step 1: Get all dependencies
    // 步骤 1：获取所有依赖项
    const dependencies = await this.getAllDependencies(projectId);

    // Step 2: Check license compliance
    // 步骤 2：检查许可证合规性
    const licenseIssues = await this.checkLicenseCompliance(dependencies);

    // Step 3: Check security vulnerabilities
    // 步骤 3：检查安全漏洞
    const securityVulnerabilities = await this.checkDependencySecurity(dependencies);

    // Step 4: Generate report
    // 步骤 4：生成报告
    const compliantCount = dependencies.length - licenseIssues.length - securityVulnerabilities.length;
    const overallStatus = this.calculateOverallStatus(licenseIssues, securityVulnerabilities);
    const recommendations = this.generateRecommendations(licenseIssues, securityVulnerabilities);

    const report: ComplianceReport = {
      timestamp: new Date().toISOString(),
      projectId: projectId,
      totalDependencies: dependencies.length,
      compliantDependencies: compliantCount,
      licenseIssues: licenseIssues,
      securityVulnerabilities: securityVulnerabilities,
      overallStatus: overallStatus,
      recommendations: recommendations
    };

    return report;
  }

  /**
   * Get all project dependencies from package.json or requirements.txt
   * 从 package.json 或 requirements.txt 获取项目的所有依赖项
   */
  private async getAllDependencies(projectId: number): Promise<DependencyInfo[]> {
    // TODO: Implement actual GitLab API call to fetch dependency files
    // 待实现：实际的 GitLab API 调用来获取依赖文件
    
    console.log('Fetching dependencies...');
    console.log('获取依赖项...');

    // Mock data for demonstration
    // 演示用的模拟数据
    return [
      {
        name: 'express',
        version: '4.18.2',
        license: 'MIT',
        isDirect: true
      },
      {
        name: 'lodash',
        version: '4.17.21',
        license: 'MIT',
        isDirect: true
      },
      {
        name: 'axios',
        version: '1.6.0',
        license: 'MIT',
        isDirect: true,
        vulnerabilities: [
          {
            id: 'CVE-2023-45857',
            severity: 'medium',
            title: 'CSRF Vulnerability',
            titleEn: 'CSRF 漏洞',
            description: 'Cross-Site Request Forgery vulnerability',
            descriptionEn: '跨站请求伪造漏洞',
            cve: 'CVE-2023-45857',
            cvss: 5.4,
            fixedIn: '1.6.1'
          }
        ]
      },
      {
        name: 'some-gpl-package',
        version: '1.0.0',
        license: 'GPL-3.0',
        isDirect: false
      }
    ];
  }

  /**
   * Check license compatibility
   * 检查许可证兼容性
   */
  private async checkLicenseCompliance(dependencies: DependencyInfo[]): Promise<LicenseCompliance[]> {
    const issues: LicenseCompliance[] = [];

    dependencies.forEach(dep => {
      if (!dep.license) {
        issues.push({
          packageName: dep.name,
          license: 'UNKNOWN',
          isCompatible: false,
          riskLevel: 'medium',
          reason: '未知许可证，需要手动审查',
          reasonEn: 'Unknown license, manual review required'
        });
        return;
      }

      const compatibleLicenses = this.licenseCompatibility[this.projectLicense] || [];
      const isCompatible = compatibleLicenses.includes(dep.license);

      // Check if using restrictive license
      if (this.restrictiveLicenses.includes(dep.license)) {
        issues.push({
          packageName: dep.name,
          license: dep.license,
          isCompatible: false,
          riskLevel: 'high',
          reason: `使用限制性许可证 ${dep.license}，可能与项目许可证 ${this.projectLicense} 不兼容`,
          reasonEn: `Using restrictive license ${dep.license}, may not be compatible with project license ${this.projectLicense}`
        });
      } else if (!isCompatible) {
        issues.push({
          packageName: dep.name,
          license: dep.license,
          isCompatible: false,
          riskLevel: 'medium',
          reason: `许可证 ${dep.license} 与项目许可证 ${this.projectLicense} 不兼容`,
          reasonEn: `License ${dep.license} is not compatible with project license ${this.projectLicense}`
        });
      }
    });

    return issues;
  }

  /**
   * Check for security vulnerabilities in dependencies
   * 检查依赖项中的安全漏洞
   */
  private async checkDependencySecurity(dependencies: DependencyInfo[]): Promise<Vulnerability[]> {
    const allVulnerabilities: Vulnerability[] = [];

    dependencies.forEach(dep => {
      if (dep.vulnerabilities) {
        dep.vulnerabilities.forEach(vuln => {
          allVulnerabilities.push({
            ...vuln,
            title: `${dep.name}@${dep.version} - ${vuln.title}`,
            titleEn: `${dep.name}@${dep.version} - ${vuln.titleEn}`,
            description: `${vuln.description} 影响 ${dep.name}@${dep.version}`,
            descriptionEn: `${vuln.descriptionEn} affects ${dep.name}@${dep.version}`
          });
        });
      }
    });

    return allVulnerabilities;
  }

  /**
   * Calculate overall compliance status
   * 计算整体合规状态
   */
  private calculateOverallStatus(
    licenseIssues: LicenseCompliance[],
    vulnerabilities: Vulnerability[]
  ): 'pass' | 'warning' | 'fail' {
    const hasCriticalVulns = vulnerabilities.some(v => v.severity === 'critical' || v.severity === 'high');
    const hasHighRiskLicenses = licenseIssues.some(l => l.riskLevel === 'high');

    if (hasCriticalVulns || hasHighRiskLicenses) {
      return 'fail';
    }

    if (licenseIssues.length > 0 || vulnerabilities.length > 0) {
      return 'warning';
    }

    return 'pass';
  }

  /**
   * Generate recommendations based on issues found
   * 根据发现的问题生成建议
   */
  private generateRecommendations(
    licenseIssues: LicenseCompliance[],
    vulnerabilities: Vulnerability[]
  ): string[] {
    const recommendations: string[] = [];

    // License recommendations
    // 许可证建议
    licenseIssues.forEach(issue => {
      if (issue.riskLevel === 'high') {
        recommendations.push(
          `🔴 高优先级：替换 ${issue.packageName} (${issue.license}) - ${issue.reasonEn}`
        );
      } else {
        recommendations.push(
          `🟡 中优先级：审查 ${issue.packageName} (${issue.license}) - ${issue.reasonEn}`
        );
      }
    });

    // Security recommendations
    // 安全建议
    vulnerabilities.forEach(vuln => {
      const priority = vuln.severity === 'critical' || vuln.severity === 'high' ? '🔴 高优先级' : '🟡 中优先级';
      recommendations.push(
        `${priority}: 更新 ${vuln.title} - ${vuln.descriptionEn}` +
        (vuln.fixedIn ? ` (修复版本：${vuln.fixedIn})` : '')
      );
    });

    if (recommendations.length === 0) {
      recommendations.push('✅ 所有依赖项都符合许可证要求且没有已知安全漏洞');
      recommendations.push('✅ All dependencies are license compliant and have no known security vulnerabilities');
    }

    return recommendations;
  }

  /**
   * Generate compliance report in markdown format
   * 生成 Markdown 格式的合规报告
   */
  generateComplianceReportMarkdown(report: ComplianceReport): string {
    const statusEmoji = {
      'pass': '✅',
      'warning': '⚠️',
      'fail': '❌'
    };

    const markdown = `
# Compliance Report / 合规性报告

## Overview / 概览

- **Status / 状态**: ${statusEmoji[report.overallStatus]} ${report.overallStatus.toUpperCase()}
- **Project ID / 项目 ID**: ${report.projectId}
- **Timestamp / 时间**: ${report.timestamp}
- **Total Dependencies / 总依赖数**: ${report.totalDependencies}
- **Compliant / 合规**: ${report.compliantDependencies}
- **Issues / 问题**: ${report.totalDependencies - report.compliantDependencies}

## License Issues / 许可证问题

${report.licenseIssues.length === 0 
  ? '✅ No license issues found / 未发现许可证问题' 
  : report.licenseIssues.map(issue => `
### ${issue.packageName} (${issue.license})
- **Risk Level / 风险级别**: ${issue.riskLevel.toUpperCase()}
- **Compatible / 兼容**: ${issue.isCompatible ? 'Yes / 是' : 'No / 否'}
- **Reason / 原因**: ${issue.reasonEn}
- **原因**: ${issue.reason}
`).join('\n')}

## Security Vulnerabilities / 安全漏洞

${report.securityVulnerabilities.length === 0
  ? '✅ No security vulnerabilities found / 未发现安全漏洞'
  : report.securityVulnerabilities.map(vuln => `
### ${vuln.title}
- **Severity / 严重程度**: ${vuln.severity.toUpperCase()}
- **CVE**: ${vuln.cve || 'N/A'}
- **CVSS Score**: ${vuln.cvss || 'N/A'}
- **Description / 描述**: ${vuln.descriptionEn}
- **Fixed In / 修复版本**: ${vuln.fixedIn || 'No fix available / 无可用修复'}
`).join('\n')}

## Recommendations / 建议

${report.recommendations.map(rec => `- ${rec}`).join('\n')}

---
*Generated by Compliance Agent / 由合规性代理生成*
    `.trim();

    return markdown;
  }

  /**
   * Post compliance report to GitLab issue or MR
   * 发布合规报告到 GitLab issue 或 MR
   */
  async postComplianceReport(projectId: number, mergeRequestIid?: number): Promise<void> {
    const report = await this.runComplianceCheck(projectId);
    const markdownReport = this.generateComplianceReportMarkdown(report);

    if (mergeRequestIid) {
      // Post as MR comment
      // 作为 MR 评论发布
      console.log(`Posting compliance report to MR !${mergeRequestIid}`);
      console.log(`正在发布合规报告到 MR !${mergeRequestIid}`);
    } else {
      // Create or update compliance issue
      // 创建或更新合规性 issue
      console.log('Creating compliance issue...');
      console.log('正在创建合规性 issue...');
    }

    console.log(markdownReport);
  }
}

export { ComplianceAgent, ComplianceReport, DependencyInfo, Vulnerability, LicenseCompliance };
