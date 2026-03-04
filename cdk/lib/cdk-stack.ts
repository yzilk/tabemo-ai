import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Construct } from 'constructs';
import * as path from 'path';

export class CdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // DynamoDB テーブル
    const usageTable = new dynamodb.Table(this, 'UsageTable', {
      tableName: 'tabemo-usage',
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl', // 翌日自動削除
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Lambda関数
    const recipeHandler = new NodejsFunction(this, 'RecipeHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      entry: path.join(__dirname, '../lambda/index.ts'),
      handler: 'handler',
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: {
        USAGE_TABLE_NAME: usageTable.tableName,
        FREE_LIMIT: '3',
      },
    });

    // LambdaにBedrock権限
    recipeHandler.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['bedrock:InvokeModel'],
      resources: ['arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-haiku-20240307-v1:0'],
    }));

    // LambdaにDynamoDB権限
    usageTable.grantReadWriteData(recipeHandler);

    // API Gateway
    const api = new apigateway.RestApi(this, 'TabemoApi', {
      restApiName: 'tabemo-api',
      deployOptions: {
        throttlingRateLimit: 10,
        throttlingBurstLimit: 20,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type'],
      },
    });

    const integration = new apigateway.LambdaIntegration(recipeHandler);
    const recipe = api.root.addResource('recipe');

    recipe.addResource('generate').addMethod('POST', integration);
    recipe.addResource('adjust').addMethod('POST', integration);
    recipe.addResource('adjust-ingredients').addMethod('POST', integration);
    recipe.addResource('adjust-step').addMethod('POST', integration);
    recipe.addResource('suggest-ingredients').addMethod('POST', integration);

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });
  }
}