import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Construct } from 'constructs';
import * as path from 'path';

export class CdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 本番ドメインを環境変数から取得（例: https://tabemo.example.com）
    const allowedOrigin = process.env.ALLOWED_ORIGIN ?? 'http://localhost:5173';

    // ── Cognito ───────────────────────────────
    const userPool = new cognito.UserPool(this, 'TabemoUserPool', {
      userPoolName: 'tabemo-users',
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: false,
        requireDigits: true,
        requireSymbols: false,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const userPoolClient = new cognito.UserPoolClient(this, 'TabemoUserPoolClient', {
      userPool,
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      generateSecret: false,
    });

    // ── DynamoDB ──────────────────────────────
    const usageTable = new dynamodb.Table(this, 'UsageTable', {
      tableName: 'tabemo-usage',
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl',
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // お気に入りレシピ（pk: user#{userId}, sk: recipe#{recipeId}）
    const favoritesTable = new dynamodb.Table(this, 'FavoritesTable', {
      tableName: 'tabemo-favorites',
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // ── Lambda ────────────────────────────────
    const recipeHandler = new NodejsFunction(this, 'RecipeHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      entry: path.join(__dirname, '../lambda/index.ts'),
      handler: 'handler',
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: {
        USAGE_TABLE_NAME: usageTable.tableName,
        FREE_LIMIT: '3',
        FAVORITES_TABLE_NAME: favoritesTable.tableName,
        FREE_FAVORITES_LIMIT: '7',
        USER_POOL_ID: userPool.userPoolId,
        ALLOWED_ORIGIN: allowedOrigin,
      },
    });

    // Haiku 4.5 はクロスリージョン推論プロファイル経由での呼び出しが必要なため、
    // us-east-1 のプロファイルARNと、ルーティング先となる各USリージョンのモデルARNを許可する
    recipeHandler.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['bedrock:InvokeModel'],
      resources: [
        `arn:aws:bedrock:us-east-1:${this.account}:inference-profile/us.anthropic.claude-haiku-4-5-20251001-v1:0`,
        'arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-haiku-4-5-20251001-v1:0',
        'arn:aws:bedrock:us-east-2::foundation-model/anthropic.claude-haiku-4-5-20251001-v1:0',
        'arn:aws:bedrock:us-west-2::foundation-model/anthropic.claude-haiku-4-5-20251001-v1:0',
      ],
    }));

    // Claude Haiku 4.5 はAWS Marketplace経由で提供されるモデルのため、
    // 呼び出し時にMarketplaceの購読状態を確認する権限が別途必要
    // （security-reviewerの指摘によりSubscribeは付与しない: 購読自体はアカウントレベルの
    //   一度きりの操作であり、任意の有料Marketplace商品を購読できてしまう過剰な権限のため。
    //   ViewSubscriptions（読み取りのみ）は "*" 固定でも安全）
    recipeHandler.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        'aws-marketplace:ViewSubscriptions',
      ],
      resources: ['*'], // aws-marketplaceアクションはリソースレベル権限非対応のため "*" 固定
    }));

    usageTable.grantReadWriteData(recipeHandler);
    favoritesTable.grantReadWriteData(recipeHandler);

    // ── API Gateway ───────────────────────────
    const api = new apigateway.RestApi(this, 'TabemoApi', {
      restApiName: 'tabemo-api',
      deployOptions: {
        throttlingRateLimit: 10,
        throttlingBurstLimit: 20,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: [allowedOrigin],
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    const integration = new apigateway.LambdaIntegration(recipeHandler);

    // ── Cognito Authorizer ────────────────────
    const authorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'TabemoAuthorizer', {
      cognitoUserPools: [userPool],
      authorizerName: 'tabemo-authorizer',
    });
    const authOptions: apigateway.MethodOptions = {
      authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    };

    const recipe = api.root.addResource('recipe');
    recipe.addResource('generate').addMethod('POST', integration, authOptions);
    recipe.addResource('adjust').addMethod('POST', integration, authOptions);
    recipe.addResource('adjust-ingredients').addMethod('POST', integration, authOptions);
    recipe.addResource('adjust-step').addMethod('POST', integration, authOptions);
    recipe.addResource('suggest-ingredients').addMethod('POST', integration, authOptions);
    recipe.addResource('weekly-generate').addMethod('POST', integration, authOptions);

    const favorites = api.root.addResource('favorites');
    favorites.addMethod('GET', integration, authOptions);
    favorites.addMethod('POST', integration, authOptions);
    favorites.addResource('{recipeId}').addMethod('DELETE', integration, authOptions);

    // ── Outputs ───────────────────────────────
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'UserPoolId', {
      value: userPool.userPoolId,
      description: 'Cognito User Pool ID',
    });

    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: userPoolClient.userPoolClientId,
      description: 'Cognito User Pool Client ID',
    });
  }
}