pipeline {
  agent any
  environment { TEST_REPO = 'https://github.com/ZobiaAli-max/FA23BDS046-BookShelf-Tests.git' }
  stages {
    stage('Get Committer') { steps { script { env.COMMITTER_EMAIL=sh(script:'git log -1 --pretty=format:%ae',returnStdout:true).trim(); env.COMMITTER_NAME=sh(script:'git log -1 --pretty=format:%an',returnStdout:true).trim(); echo "Pushed by ${env.COMMITTER_NAME} <${env.COMMITTER_EMAIL}>" } } }
    stage('Build') { steps { sh 'docker compose down || true'; sh 'docker compose up -d --build'; sh 'for i in $(seq 1 30); do curl -sf http://localhost:5000/health && exit 0; sleep 3; done; docker compose logs; exit 1' } }
    stage('Test') { steps { dir('tests') { git branch:'main', url:"${TEST_REPO}" }; sh 'docker run --rm --network host -v "$PWD/tests":/app -w /app -v m2cache:/root/.m2 -e BASE_URL=http://localhost:5000 markhobson/maven-chrome:jdk-17 sh -c "mvn -B test; rc=\\$?; chown -R $(id -u):$(id -g) /app; exit \\$rc"' } }
  }
  post {
    always {
      junit allowEmptyResults:true, testResults:'tests/target/surefire-reports/*.xml'
      emailext(
        to: "${env.COMMITTER_EMAIL}",
        subject: "${env.JOB_NAME} #${env.BUILD_NUMBER} - ${currentBuild.currentResult}",
        body: "Build result: ${currentBuild.currentResult}\nCommitter: ${env.COMMITTER_NAME} <${env.COMMITTER_EMAIL}>\nBuild URL: ${env.BUILD_URL}",
        attachLog: true
      )
    }
  }
}
