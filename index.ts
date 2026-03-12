/**
 * GitLab Intelligent Code Review & Security Fix Agent
 * 智能代码审查和安全修复代理
 * 
 * Main entry point for the agent system
 * 代理系统的主入口
 */

import { CodeReviewAgent } from './agents/code-review/code-review-agent';
import { SecurityFixAgent } from './agents/security-fix/security-fix-agent';
import { ComplianceAgent } from './agents/compliance/compliance-agent';
import { DeploymentValidationAgent } from './agents/deployment-validation/deployment-validation-agent';

interface AgentConfig {
  gitlabApiUrl: string;
  gitlabToken: string;
  projectLicense: string;
}

class GitLabAIAgent {
  private codeReviewAgent: CodeReviewAgent;
  private securityFixAgent: SecurityFixAgent;
  private complianceAgent: ComplianceAgent;
  private deploymentValidationAgent: DeploymentValidationAgent;

  constructor(config: AgentConfig) {
    this.codeReviewAgent = new CodeReviewAgent(
      config.gitlabApiUrl,
      config.gitlabToken
    );
    
    this.securityFixAgent = new SecurityFixAgent(
      config.gitlabApiUrl,
      config.gitlabToken
    );
    
    this.complianceAgent = new ComplianceAgent(
      config.gitlabApiUrl,
      config.gitlabToken,
      config.projectLicense
    );
    
    this.deploymentValidationAgent = new DeploymentValidationAgent(
      config.gitlabApiUrl,
      config.gitlabToken
    );
  }

  /**
   * Process a merge request event
   * 处理合并请求事件
   */
  async processMergeRequest(projectId: number, mergeRequestIid: number): Promise<void> {
    console.log(`Processing MR !${mergeRequestIid} for project ${projectId}`);
    console.log(`正在处理项目 ${projectId} 的 MR !${mergeRequestIid}`);

    try {
      // Step 1: Code review
      // 步骤 1：代码审查
      console.log('Step 1: Running code review...');
      console.log('步骤 1：运行代码审查...');
      const reviewResult = await this.codeReviewAgent.reviewMergeRequest(
        projectId,
        mergeRequestIid
      );
      console.log(`Code review completed. Found ${reviewResult.issues.length} issues.`);
      console.log(`代码审查完成。发现 ${reviewResult.issues.length} 个问题。`);

      // Step 2: Security scan
      // 步骤 2：安全扫描
      console.log('Step 2: Running security scan...');
      console.log('步骤 2：运行安全扫描...');
      // Security scan is triggered automatically by the flow
      // 安全扫描由流程自动触发

      // Step 3: Compliance check
      // 步骤 3：合规性检查
      console.log('Step 3: Running compliance check...');
      console.log('步骤 3：运行合规性检查...');
      await this.complianceAgent.postComplianceReport(projectId, mergeRequestIid);

      console.log(`MR !${mergeRequestIid} processing completed.`);
      console.log(`MR !${mergeRequestIid} 处理完成。`);
    } catch (error) {
      console.error('Error processing merge request:', error);
      console.error('处理合并请求时出错:', error);
      throw error;
    }
  }

  /**
   * Process a pipeline event
   * 处理流水线事件
   */
  async processPipeline(projectId: number, pipelineId: number): Promise<void> {
    console.log(`Processing pipeline ${pipelineId} for project ${projectId}`);
    console.log(`正在处理项目 ${projectId} 的流水线 ${pipelineId}`);

    try {
      // Run deployment validation
      // 运行部署验证
      const validationResult = await this.deploymentValidationAgent.validateDeployment(
        projectId,
        pipelineId
      );

      if (validationResult.isReadyForDeployment) {
        console.log('✅ Deployment validation passed. Ready to deploy.');
        console.log('✅ 部署验证通过。可以部署。');
      } else {
        console.log('❌ Deployment validation failed. Issues found:');
        console.log('❌ 部署验证失败。发现的问题:');
        validationResult.recommendations.forEach(rec => {
          console.log(`  - ${rec}`);
        });
      }
    } catch (error) {
      console.error('Error processing pipeline:', error);
      console.error('处理流水线时出错:', error);
      throw error;
    }
  }

  /**
   * Run scheduled compliance check
   * 运行定时合规性检查
   */
  async runScheduledComplianceCheck(projectId: number): Promise<void> {
    console.log(`Running scheduled compliance check for project ${projectId}`);
    console.log(`正在为项目 ${projectId} 运行定时合规性检查`);

    try {
      await this.complianceAgent.postComplianceReport(projectId);
      console.log('Compliance check completed.');
      console.log('合规性检查完成。');
    } catch (error) {
      console.error('Error running compliance check:', error);
      console.error('运行合规性检查时出错:', error);
      throw error;
    }
  }

  /**
   * Get all agents
   * 获取所有代理
   */
  getAgents() {
    return {
      codeReview: this.codeReviewAgent,
      securityFix: this.securityFixAgent,
      compliance: this.complianceAgent,
      deploymentValidation: this.deploymentValidationAgent
    };
  }
}

// Export for use in GitLab Duo Agent Platform
// 导出供 GitLab Duo Agent Platform 使用
export { GitLabAIAgent, AgentConfig };

// Example usage
// 使用示例
if (require.main === module) {
  const config: AgentConfig = {
    gitlabApiUrl: process.env.GITLAB_API_URL || 'https://gitlab.com',
    gitlabToken: process.env.GITLAB_TOKEN || '',
    projectLicense: process.env.PROJECT_LICENSE || 'MIT'
  };

  const agent = new GitLabAIAgent(config);

  // Example: Process a merge request
  // 示例：处理合并请求
  const projectId = 12345;
  const mergeRequestIid = 42;
  
  agent.processMergeRequest(projectId, mergeRequestIid)
    .then(() => console.log('Success / 成功'))
    .catch(err => console.error('Error / 错误:', err));
}
