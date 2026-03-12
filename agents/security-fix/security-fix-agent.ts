/**
 * Security Fix Agent - Automatic Security Vulnerability Detection and Fixing
 * 安全修复代理 - 自动安全漏洞检测和修复
 * 
 * This agent detects security vulnerabilities and automatically generates fixes
 * 该代理检测安全漏洞并自动生成修复方案
 */

interface SecurityFix {
  id: string;
  vulnerabilityType: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  descriptionEn: string;
  originalCode: string;
  fixedCode: string;
  filePath: string;
  lineNumber: number;
  explanation: string;
  explanationEn: string;
}

interface SecurityScanResult {
  vulnerabilities: SecurityFix[];
  summary: string;
  riskLevel: 'critical' | 'high' | 'medium' | 'low';
  autoFixable: number;
}

class SecurityFixAgent {
  private gitlabApiUrl: string;
  private gitlabToken: string;

  constructor(gitlabApiUrl: string, gitlabToken: string) {
    this.gitlabApiUrl = gitlabApiUrl;
    this.gitlabToken = gitlabToken;
  }

  /**
   * Scan code for security vulnerabilities
   * 扫描代码中的安全漏洞
   * @param code - Source code to scan
   * @param filePath - Path of the file
   * @returns Security scan results
   */
  async scanForVulnerabilities(code: string, filePath: string): Promise<SecurityScanResult> {
    console.log(`Scanning ${filePath} for security vulnerabilities...`);
    console.log(`正在扫描 ${filePath} 的安全漏洞...`);

    const vulnerabilities: SecurityFix[] = [];

    // 1. SQL Injection Detection and Fix
    // SQL 注入检测和修复
    const sqlInjections = this.detectSQLInjection(code, filePath);
    vulnerabilities.push(...sqlInjections);

    // 2. XSS Vulnerability Detection and Fix
    // XSS 漏洞检测和修复
    const xssVulnerabilities = this.detectXSS(code, filePath);
    vulnerabilities.push(...xssVulnerabilities);

    // 3. Hardcoded Secrets Detection and Fix
    // 硬编码密钥检测和修复
    const hardcodedSecrets = this.detectHardcodedSecrets(code, filePath);
    vulnerabilities.push(...hardcodedSecrets);

    // 4. Command Injection Detection and Fix
    // 命令注入检测和修复
    const commandInjections = this.detectCommandInjection(code, filePath);
    vulnerabilities.push(...commandInjections);

    // 5. Path Traversal Detection and Fix
    // 路径遍历检测和修复
    const pathTraversals = this.detectPathTraversal(code, filePath);
    vulnerabilities.push(...pathTraversals);

    // Calculate risk level
    // 计算风险级别
    const riskLevel = this.calculateRiskLevel(vulnerabilities);
    const autoFixable = vulnerabilities.filter(v => v.fixedCode !== '').length;

    return {
      vulnerabilities,
      summary: this.generateSecuritySummary(vulnerabilities),
      riskLevel,
      autoFixable
    };
  }

  /**
   * Detect SQL injection vulnerabilities
   * 检测 SQL 注入漏洞
   */
  private detectSQLInjection(code: string, filePath: string): SecurityFix[] {
    const vulnerabilities: SecurityFix[] = [];
    const id = Date.now();

    // Pattern 1: String concatenation in SQL queries
    // 模式 1：SQL 查询中的字符串拼接
    const patterns = [
      {
        regex: /(execute|query|raw)\s*\(\s*`[^`]*\$\{[^}]+\}[^`]*`\)/g,
        type: 'Template literal SQL injection'
      },
      {
        regex: /(execute|query|raw)\s*\(\s*['"][^'"]*\s*\+\s*[^)]+\)/g,
        type: 'String concatenation SQL injection'
      }
    ];

    patterns.forEach(({ regex, type }) => {
      const matches = code.match(regex);
      if (matches) {
        matches.forEach((match, index) => {
          const lineNumber = this.getLineNumber(code, match);
          const fixedCode = this.fixSQLInjection(match);

          vulnerabilities.push({
            id: `sql-injection-${id}-${index}`,
            vulnerabilityType: 'SQL Injection',
            severity: 'critical',
            description: `发现 SQL 注入漏洞：${type}`,
            descriptionEn: `SQL injection vulnerability detected: ${type}`,
            originalCode: match,
            fixedCode: fixedCode,
            filePath: filePath,
            lineNumber: lineNumber,
            explanation: '使用参数化查询代替字符串拼接可以防止 SQL 注入攻击',
            explanationEn: 'Use parameterized queries instead of string concatenation to prevent SQL injection attacks'
          });
        });
      }
    });

    return vulnerabilities;
  }

  /**
   * Fix SQL injection by converting to parameterized query
   * 通过转换为参数化查询来修复 SQL 注入
   */
  private fixSQLInjection(vulnerableCode: string): string {
    // This is a simplified fix - in real implementation, would need more sophisticated parsing
    // 这是一个简化的修复 - 实际实现中需要更复杂的解析
    
    const fixedCode = vulnerableCode
      .replace(/\$\{([^}]+)\}/g, '?')
      .replace(/(['"])\s*\+\s*([^'"]+)\s*\+\s*(['"])/g, '?');

    return `// Fixed: Use parameterized query
// 已修复：使用参数化查询
const params = [/* extract parameters */];
db.${fixedCode.replace(/\([^)]*\)/, '(params)')}`;
  }

  /**
   * Detect XSS vulnerabilities
   * 检测 XSS 漏洞
   */
  private detectXSS(code: string, filePath: string): SecurityFix[] {
    const vulnerabilities: SecurityFix[] = [];
    const id = Date.now();

    // Pattern: Using innerHTML with user input
    // 模式：将 innerHTML 与用户输入一起使用
    const innerHTMLPattern = /\.innerHTML\s*=\s*[^;]+/g;
    const matches = code.match(innerHTMLPattern);

    if (matches) {
      matches.forEach((match, index) => {
        const lineNumber = this.getLineNumber(code, match);
        
        vulnerabilities.push({
          id: `xss-${id}-${index}`,
          vulnerabilityType: 'Cross-Site Scripting (XSS)',
          severity: 'high',
          description: '发现潜在的 XSS 漏洞：直接使用 innerHTML 可能执行恶意脚本',
          descriptionEn: 'Potential XSS vulnerability: Using innerHTML directly may execute malicious scripts',
          originalCode: match,
          fixedCode: match.replace('.innerHTML', '.textContent'),
          filePath: filePath,
          lineNumber: lineNumber,
          explanation: '使用 textContent 代替 innerHTML 可以防止 XSS 攻击，或者使用 DOMPurify 等库进行清理',
          explanationEn: 'Use textContent instead of innerHTML to prevent XSS attacks, or use libraries like DOMPurify for sanitization'
        });
      });
    }

    return vulnerabilities;
  }

  /**
   * Detect hardcoded secrets (passwords, API keys, tokens)
   * 检测硬编码的密钥（密码、API 密钥、令牌）
   */
  private detectHardcodedSecrets(code: string, filePath: string): SecurityFix[] {
    const vulnerabilities: SecurityFix[] = [];
    const id = Date.now();

    const secretPatterns = [
      {
        regex: /(password|passwd|pwd)\s*[:=]\s*['"][^'"]{4,}['"]/gi,
        type: 'Hardcoded Password'
      },
      {
        regex: /(api_key|apikey|api-key)\s*[:=]\s*['"][^'"]{8,}['"]/gi,
        type: 'Hardcoded API Key'
      },
      {
        regex: /(secret|secret_key)\s*[:=]\s*['"][^'"]{8,}['"]/gi,
        type: 'Hardcoded Secret'
      },
      {
        regex: /(token|auth_token|access_token)\s*[:=]\s*['"][^'"]{8,}['"]/gi,
        type: 'Hardcoded Token'
      },
      {
        regex: /(private_key|privatekey)\s*[:=]\s*['"][^'"]{20,}['"]/gi,
        type: 'Hardcoded Private Key'
      }
    ];

    secretPatterns.forEach(({ regex, type }) => {
      const matches = code.match(regex);
      if (matches) {
        matches.forEach((match, index) => {
          const lineNumber = this.getLineNumber(code, match);
          const variableName = match.split(/[:=]/)[0].trim();

          vulnerabilities.push({
            id: `secret-${id}-${index}`,
            vulnerabilityType: type,
            severity: 'critical',
            description: `发现硬编码的敏感信息：${type}`,
            descriptionEn: `Found hardcoded sensitive information: ${type}`,
            originalCode: match,
            fixedCode: `const ${variableName} = process.env.${variableName.toUpperCase()};`,
            filePath: filePath,
            lineNumber: lineNumber,
            explanation: '将敏感信息移至环境变量中，不要硬编码在源代码中',
            explanationEn: 'Move sensitive information to environment variables, do not hardcode in source code'
          });
        });
      }
    });

    return vulnerabilities;
  }

  /**
   * Detect command injection vulnerabilities
   * 检测命令注入漏洞
   */
  private detectCommandInjection(code: string, filePath: string): SecurityFix[] {
    const vulnerabilities: SecurityFix[] = [];
    const id = Date.now();

    // Pattern: exec/spawn with user input
    // 模式：exec/spawn 与用户输入一起使用
    const commandPatterns = [
      {
        regex: /(exec|execSync|spawn|spawnSync)\s*\(\s*`[^`]*\$\{[^}]+\}/g,
        type: 'Command Injection via Template Literal'
      },
      {
        regex: /(exec|execSync)\s*\([^)]*\+[^)]+\)/g,
        type: 'Command Injection via String Concatenation'
      }
    ];

    commandPatterns.forEach(({ regex, type }) => {
      const matches = code.match(regex);
      if (matches) {
        matches.forEach((match, index) => {
          const lineNumber = this.getLineNumber(code, match);

          vulnerabilities.push({
            id: `cmd-injection-${id}-${index}`,
            vulnerabilityType: 'Command Injection',
            severity: 'critical',
            description: `发现命令注入漏洞：${type}`,
            descriptionEn: `Command injection vulnerability: ${type}`,
            originalCode: match,
            fixedCode: '// Use execFile or spawn with separate arguments\n// 使用 execFile 或 spawn 并传入单独的参数\n// Example: execFile(command, [args])',
            filePath: filePath,
            lineNumber: lineNumber,
            explanation: '使用 execFile 或 spawn 并将命令和参数分开传递，避免 shell 注入',
            explanationEn: 'Use execFile or spawn and pass command and arguments separately to avoid shell injection'
          });
        });
      }
    });

    return vulnerabilities;
  }

  /**
   * Detect path traversal vulnerabilities
   * 检测路径遍历漏洞
   */
  private detectPathTraversal(code: string, filePath: string): SecurityFix[] {
    const vulnerabilities: SecurityFix[] = [];
    const id = Date.now();

    // Pattern: File operations with user input without validation
    // 模式：文件操作与用户输入一起使用但没有验证
    const pathPatterns = [
      /fs\.(readFile|writeFile|appendFile|exists)\s*\([^)]*\+[^)]+\)/g,
      /path\.join\s*\([^)]*\+[^)]+\)/g
    ];

    pathPatterns.forEach((regex) => {
      const matches = code.match(regex);
      if (matches) {
        matches.forEach((match, index) => {
          const lineNumber = this.getLineNumber(code, match);

          vulnerabilities.push({
            id: `path-traversal-${id}-${index}`,
            vulnerabilityType: 'Path Traversal',
            severity: 'high',
            description: '发现潜在的路径遍历漏洞：用户输入未经过验证就用于文件操作',
            descriptionEn: 'Potential path traversal vulnerability: User input used in file operations without validation',
            originalCode: match,
            fixedCode: '// Validate and sanitize file path\n// 验证和清理文件路径\nconst sanitizedPath = path.resolve(baseDir, userInput);\nif (!sanitizedPath.startsWith(baseDir)) {\n  throw new Error("Invalid path");\n}',
            filePath: filePath,
            lineNumber: lineNumber,
            explanation: '在访问文件之前验证路径，确保不会访问预期目录之外的文件',
            explanationEn: 'Validate the path before accessing files to ensure it does not access files outside the expected directory'
          });
        });
      }
    });

    return vulnerabilities;
  }

  /**
   * Calculate overall risk level based on vulnerabilities
   * 根据漏洞计算整体风险级别
   */
  private calculateRiskLevel(vulnerabilities: SecurityFix[]): 'critical' | 'high' | 'medium' | 'low' {
    if (vulnerabilities.some(v => v.severity === 'critical')) {
      return 'critical';
    }
    if (vulnerabilities.some(v => v.severity === 'high')) {
      return 'high';
    }
    if (vulnerabilities.some(v => v.severity === 'medium')) {
      return 'medium';
    }
    return 'low';
  }

  /**
   * Generate a security scan summary
   * 生成安全扫描摘要
   */
  private generateSecuritySummary(vulnerabilities: SecurityFix[]): string {
    const critical = vulnerabilities.filter(v => v.severity === 'critical').length;
    const high = vulnerabilities.filter(v => v.severity === 'high').length;
    const medium = vulnerabilities.filter(v => v.severity === 'medium').length;
    const low = vulnerabilities.filter(v => v.severity === 'low').length;

    const summary = `
## Security Scan Summary / 安全扫描摘要

### Vulnerability Count / 漏洞统计
- 🔴 Critical / 严重：${critical}
- 🟠 High / 高：${high}
- 🟡 Medium / 中：${medium}
- 🟢 Low / 低：${low}
- 📊 Total / 总计：${vulnerabilities.length}

### Risk Assessment / 风险评估
${critical > 0 ? '🚨 CRITICAL: Immediate action required!' : '✅ No critical vulnerabilities'}
${high > 0 ? '⚠️ HIGH: Priority fixes needed' : '✅ No high severity vulnerabilities'}

### Vulnerability Types / 漏洞类型
${this.getVulnerabilityTypes(vulnerabilities)}
    `.trim();

    return summary;
  }

  /**
   * Get unique vulnerability types
   * 获取唯一的漏洞类型
   */
  private getVulnerabilityTypes(vulnerabilities: SecurityFix[]): string {
    const types = [...new Set(vulnerabilities.map(v => v.vulnerabilityType))];
    return types.map(type => `- ${type}`).join('\n');
  }

  /**
   * Create a merge request with security fixes
   * 创建包含安全修复的合并请求
   */
  async createSecurityFixMR(
    projectId: number,
    sourceBranch: string,
    targetBranch: string,
    vulnerabilities: SecurityFix[]
  ): Promise<void> {
    console.log(`Creating security fix MR for ${vulnerabilities.length} vulnerabilities...`);
    console.log(`正在为 ${vulnerabilities.length} 个漏洞创建安全修复 MR...`);

    // TODO: Implement actual GitLab API call to create MR
    // 待实现：实际的 GitLab API 调用来创建 MR
    
    const mrTitle = `Security Fixes: ${vulnerabilities.length} vulnerabilities addressed`;
    const mrDescription = this.generateMRDescription(vulnerabilities);

    console.log(`MR Title: ${mrTitle}`);
    console.log(`MR Description: ${mrDescription}`);
  }

  /**
   * Generate MR description for security fixes
   * 为安全修复生成 MR 描述
   */
  private generateMRDescription(vulnerabilities: SecurityFix[]): string {
    const description = `
## Security Fix Merge Request / 安全修复合并请求

### Summary / 摘要
This MR automatically fixes ${vulnerabilities.length} security vulnerabilities detected by the Security Fix Agent.
本 MR 自动修复由安全修复代理检测到的 ${vulnerabilities.length} 个安全漏洞。

### Changes / 更改
${vulnerabilities.map((v, i) => `
#### ${i + 1}. ${v.vulnerabilityType} (${v.severity.toUpperCase()})
- **File / 文件**: \`${v.filePath}\`
- **Line / 行**: ${v.lineNumber}
- **Issue / 问题**: ${v.descriptionEn}
- **Fix / 修复**: ${v.explanationEn}
`).join('\n')}

### Testing / 测试
- [ ] All existing tests pass / 所有现有测试通过
- [ ] Security scan passes / 安全扫描通过
- [ ] No regressions / 无回归

### References / 参考
- OWASP Top 10: https://owasp.org/www-project-top-ten/
- CWE: https://cwe.mitre.org/
    `.trim();

    return description;
  }

  /**
   * Helper method to get line number
   * 获取行号的辅助方法
   */
  private getLineNumber(code: string, pattern: string): number {
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(pattern)) {
        return i + 1;
      }
    }
    return 1;
  }
}

export { SecurityFixAgent, SecurityFix, SecurityScanResult };
