FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /workspace
COPY pom.xml .
RUN mvn -B -ntp dependency:go-offline
COPY frontend ./frontend
COPY src ./src
RUN mvn -B -ntp clean verify
FROM eclipse-temurin:17-jre
WORKDIR /app
RUN groupadd --system stageflow && useradd --system --gid stageflow stageflow
COPY --from=build /workspace/target/stageflow-1.0.0-SNAPSHOT.jar app.jar
USER stageflow
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]
