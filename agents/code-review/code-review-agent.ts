/**
 * Code Review Agent - Core Implementation
 * 代码审查代理 - 核心实现
 * 
 * This agent automatically reviews merge requests and provides feedback
 * 该代理自动审查合并请求并提供反馈
 */

interface CodeReviewConfig {
  maxCommentsPerMR: number;
  severityLevels: string[];
  autoComment: boolean;
}

interface ReviewResult {
  issues: Issue[];
  summary: string;
  score: number;
}

interface Issue {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  message: string;
  messageEn: string;
  filePath: string;
  lineNumber: number;
  suggestion?: string;
  suggestionEn?: string;
}

class CodeReviewAgent {
  private config: CodeReviewConfig;
  private gitlabApiUrl: string;
  private gitlabToken: string;

  constructor(gitlabApiUrl: string, gitlabToken: string) {
    this.gitlabApiUrl = gitlabApiUrl;
    this.gitlabToken = gitlabToken;
    this.config = {
      maxCommentsPerMR: 10,
      severityLevels: ['critical', 'high', 'medium', 'low'],
      autoComment: true
    };
  }

  /**
   * Review a merge request
   * 审查合并请求
   * @param projectId - GitLab project ID
   * @param mergeRequestIid - Merge request internal ID
   * @returns Review results
   */
  async reviewMergeRequest(
    projectId: number,
    mergeRequestIid: number
  ): Promise<ReviewResult> {
    console.log(`Starting code review for MR !${mergeRequestIid}`);
    console.log(`开始审查合并请求 !${mergeRequestIid}`);

    // Step 1: Get merge request details
    // 步骤 1：获取合并请求详情
    const mrDetails = await this.getMergeRequestDetails(projectId, mergeRequestIid);
    
    // Step 2: Get file changes
    // 步骤 2：获取文件更改
    const changes = await this.getMergeRequestChanges(projectId, mergeRequestIid);

    // Step 3: Analyze each changed file
    // 步骤 3：分析每个更改的文件
    const issues: Issue[] = [];
    for (const change of changes) {
      const fileIssues = await this.analyzeFile(change);
      issues.push(...fileIssues);
    }

    // Step 4: Generate summary
    // 步骤 4：生成摘要
    const summary = this.generateSummary(issues);
    const score = this.calculateScore(issues);

    // Step 5: Post comments if enabled
    // 步骤 5：如果启用则发布评论
    if (this.config.autoComment && issues.length > 0) {
      await this.postReviewComments(
        projectId,
        mergeRequestIid,
        issues.slice(0, this.config.maxCommentsPerMR)
      );
    }

    return {
      issues,
      summary,
      score
    };
  }

  /**
   * Analyze a single file for code quality issues
   * 分析单个文件的代码质量问题
   */
  private async analyzeFile(change: any): Promise<Issue[]> {
    const issues: Issue[] = [];
    const { new_path, diff } = change;

    // Check for common code quality issues
    // 检查常见代码质量问题
    
    // 1. Check for console.log statements in production code
    // 检查生产代码中的 console.log 语句
    const consoleLogPattern = /console\.(log|debug|info|warn|error)/g;
    const consoleLogMatches = diff.match(consoleLogPattern);
    if (consoleLogMatches) {
      issues.push({
        id: `console-log-${Date.now()}`,
        severity: 'low',
        category: 'Code Quality',
        message: '发现调试语句（console.log），在生产代码中应该移除',
        messageEn: 'Found debug statement (console.log), should be removed in production code',
        filePath: new_path,
        lineNumber: this.extractLineNumber(diff, consoleLogMatches[0]),
        suggestion: '移除 console.log 语句或使用适当的日志库',
        suggestionEn: 'Remove console.log statements or use proper logging library'
      });
    }

    // 2. Check for TODO/FIXME comments
    // 检查 TODO/FIXME 注释
    const todoPattern = /(TODO|FIXME|XXX|HACK)/gi;
    const todoMatches = diff.match(todoPattern);
    if (todoMatches) {
      issues.push({
        id: `todo-comment-${Date.now()}`,
        severity: 'low',
        category: 'Code Quality',
        message: '发现待处理注释，建议尽快完成相关工作',
        messageEn: 'Found TODO comment, recommend completing the related work as soon as possible',
        filePath: new_path,
        lineNumber: this.extractLineNumber(diff, todoMatches[0]),
        suggestion: '创建相应的任务追踪或完成待处理的工作',
        suggestionEn: 'Create corresponding task tracking or complete the pending work'
      });
    }

    // 3. Check for long functions
    // 检查过长的函数
    const functionPattern = /(function\s+\w+|const\s+\w+\s*=\s*(?:async\s+)?\([^)]*\)\s*=>)/g;
    if (functionPattern.test(diff)) {
      const lines = diff.split('\n');
      if (lines.length > 50) {
        issues.push({
          id: `long-function-${Date.now()}`,
          severity: 'medium',
          category: 'Code Quality',
          message: '函数过长，建议拆分为更小的函数',
          messageEn: 'Function is too long, recommend splitting into smaller functions',
          filePath: new_path,
          lineNumber: 1,
          suggestion: '将函数拆分为多个职责单一的小函数，提高可读性和可维护性',
          suggestionEn: 'Split the function into multiple smaller functions with single responsibilities'
        });
      }
    }

    // 4. Check for magic numbers
    // 检查魔法数字
    const magicNumberPattern = /[^a-zA-Z0-9_](\d{2,})(?![a-zA-Z0-9_])/g;
    const magicNumbers = diff.match(magicNumberPattern);
    if (magicNumbers && magicNumbers.length > 0) {
      issues.push({
        id: `magic-number-${Date.now()}`,
        severity: 'low',
        category: 'Code Quality',
        message: '发现魔法数字，建议使用命名常量',
        messageEn: 'Found magic numbers, recommend using named constants',
        filePath: new_path,
        lineNumber: this.extractLineNumber(diff, magicNumbers[0]),
        suggestion: '将魔法数字提取为命名常量，提高代码可读性',
        suggestionEn: 'Extract magic numbers into named constants for better readability'
      });
    }

    return issues;
  }

  /**
   * Check for security vulnerabilities
   * 检查安全漏洞
   */
  private async checkSecurityVulnerabilities(change: any): Promise<Issue[]> {
    const issues: Issue[] = [];
    const { diff } = change;

    // 1. Check for SQL injection vulnerabilities
    // 检查 SQL 注入漏洞
    const sqlInjectionPattern = /(execute|query|raw)\s*\(\s*`?[^`]*\$\{[^}]+\}/gi;
    if (sqlInjectionPattern.test(diff)) {
      issues.push({
        id: `sql-injection-${Date.now()}`,
        severity: 'critical',
        category: 'Security',
        message: '发现潜在的 SQL 注入漏洞，使用字符串拼接构建 SQL 查询',
        messageEn: 'Potential SQL injection vulnerability detected, using string concatenation for SQL queries',
        filePath: change.new_path,
        lineNumber: 1,
        suggestion: '使用参数化查询或 ORM 来防止 SQL 注入',
        suggestionEn: 'Use parameterized queries or ORM to prevent SQL injection'
      });
    }

    // 2. Check for hardcoded secrets
    // 检查硬编码的密钥
    const secretPattern = /(password|secret|api_key|apikey|token|credential)\s*[:=]\s*['"][^'"]{8,}['"]/gi;
    const secretMatches = diff.match(secretPattern);
    if (secretMatches) {
      issues.push({
        id: `hardcoded-secret-${Date.now()}`,
        severity: 'critical',
        category: 'Security',
        message: '发现硬编码的密钥或密码，这是严重的安全风险',
        messageEn: 'Found hardcoded secret or password, this is a serious security risk',
        filePath: change.new_path,
        lineNumber: 1,
        suggestion: '使用环境变量或密钥管理服务来存储敏感信息',
        suggestionEn: 'Use environment variables or secret management service to store sensitive information'
      });
    }

    // 3. Check for XSS vulnerabilities
    // 检查 XSS 漏洞
    const xssPattern = /(innerHTML|dangerouslySetInnerHTML|v-html)\s*=/gi;
    if (xssPattern.test(diff)) {
      issues.push({
        id: `xss-vulnerability-${Date.now()}`,
        severity: 'high',
        category: 'Security',
        message: '发现潜在的 XSS 漏洞，直接使用 innerHTML 可能导致跨站脚本攻击',
        messageEn: 'Potential XSS vulnerability detected, using innerHTML directly may lead to cross-site scripting attacks',
        filePath: change.new_path,
        lineNumber: 1,
        suggestion: '使用文本内容或适当的 HTML 转义函数',
        suggestionEn: 'Use textContent or proper HTML escaping functions'
      });
    }

    return issues;
  }

  /**
   * Generate a summary of review findings
   * 生成审查结果摘要
   */
  private generateSummary(issues: Issue[]): string {
    const critical = issues.filter(i => i.severity === 'critical').length;
    const high = issues.filter(i => i.severity === 'high').length;
    const medium = issues.filter(i => i.severity === 'medium').length;
    const low = issues.filter(i => i.severity === 'low').length;

    const summary = `
## Code Review Summary / 代码审查摘要

### Overall Assessment / 总体评估
- 🔴 Critical / 严重：${critical}
- 🟠 High / 高：${high}
- 🟡 Medium / 中：${medium}
- 🟢 Low / 低：${low}
- 📊 Total / 总计：${issues.length} issues

### Recommendations / 建议
${critical > 0 ? '⚠️ 必须立即修复严重问题' : '✅ 没有严重问题'}
${high > 0 ? '⚠️ 建议优先修复高风险问题' : '✅ 没有高风险问题'}
${issues.length === 0 ? '🎉 代码质量良好，没有发现问题' : ''}
    `.trim();

    return summary;
  }

  /**
   * Calculate a quality score based on issues
   * 根据问题计算质量分数
   */
  private calculateScore(issues: Issue[]): number {
    const weights = {
      critical: 10,
      high: 5,
      medium: 2,
      low: 1
    };

    const totalDeduction = issues.reduce((sum, issue) => {
      return sum + weights[issue.severity];
    }, 0);

    const maxScore = 100;
    const score = Math.max(0, maxScore - totalDeduction);
    
    return score;
  }

  /**
   * Post review comments to GitLab MR
   * 发布审查评论到 GitLab MR
   */
  private async postReviewComments(
    projectId: number,
    mergeRequestIid: number,
    issues: Issue[]
  ): Promise<void> {
    // Group issues by file
    // 按文件分组问题
    const issuesByFile = issues.reduce((acc, issue) => {
      if (!acc[issue.filePath]) {
        acc[issue.filePath] = [];
      }
      acc[issue.filePath].push(issue);
      return acc;
    }, {} as Record<string, Issue[]>);

    // Post comments for each file
    // 为每个文件发布评论
    for (const [filePath, fileIssues] of Object.entries(issuesByFile)) {
      for (const issue of fileIssues) {
        const comment = `
### ${issue.category} - ${issue.severity.toUpperCase()}

**Issue / 问题:**
${issue.messageEn}
${issue.message}

**Location / 位置:**
\`${filePath}:${issue.lineNumber}\`

**Suggestion / 建议:**
${issue.suggestionEn}
${issue.suggestion}
        `.trim();

        // TODO: Implement actual GitLab API call
        // 待实现：实际的 GitLab API 调用
        console.log(`Posting comment to ${filePath}:${issue.lineNumber}`);
        console.log(`发布评论到 ${filePath}:${issue.lineNumber}`);
      }
    }
  }

  /**
   * Helper method to extract line number from diff
   * 从 diff 中提取行号的辅助方法
   */
  private extractLineNumber(diff: string, pattern: string): number {
    const lines = diff.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(pattern)) {
        return i + 1;
      }
    }
    return 1;
  }

  /**
   * Get merge request details from GitLab API
   * 从 GitLab API 获取合并请求详情
   */
  private async getMergeRequestDetails(projectId: number, mergeRequestIid: number): Promise<any> {
    // TODO: Implement actual GitLab API call
    // 待实现：实际的 GitLab API 调用
    console.log('Fetching MR details...');
    console.log('获取合并请求详情...');
    return {};
  }

  /**
   * Get merge request changes from GitLab API
   * 从 GitLab API 获取合并请求更改
   */
  private async getMergeRequestChanges(projectId: number, mergeRequestIid: number): Promise<any[]> {
    // TODO: Implement actual GitLab API call
    // 待实现：实际的 GitLab API 调用
    console.log('Fetching MR changes...');
    console.log('获取合并请求更改...');
    return [];
  }
}

export { CodeReviewAgent, ReviewResult, Issue, CodeReviewConfig };
