import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Construct } from 'constructs';
import * as path from 'path';

export class CdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Secrets Manager に Gemini API キーを格納
    const geminiSecret = new secretsmanager.Secret(this, 'GeminiApiKey', {
      secretName: 'tabemo/gemini-api-key',
      description: 'Gemini API Key for AIタベモ',
    });

    // Lambda関数
    const recipeHandler = new NodejsFunction(this, 'RecipeHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      entry: path.join(__dirname, '../lambda/index.ts'),
      handler: 'handler',
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: {
        GEMINI_SECRET_ARN: geminiSecret.secretArn,
      },
    });

    // LambdaにSecretsManagerの読み取り権限を付与
    geminiSecret.grantRead(recipeHandler);

    // API Gateway
    const api = new apigateway.RestApi(this, 'TabemoApi', {
      restApiName: 'tabemo-api',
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

    // API GatewayのURLを出力
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });
  }
}
