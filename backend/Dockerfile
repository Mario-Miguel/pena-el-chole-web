# syntax=docker/dockerfile:1
#
# Imagen del backend: build con Maven y ejecución solo con JRE.
#   docker build -t pena-backend backend
# Los tests necesitan Docker (Testcontainers): se ejecutan fuera, con ./mvnw test

ARG JAVA_VERSION=21

FROM eclipse-temurin:${JAVA_VERSION}-jdk AS build
WORKDIR /app

COPY mvnw pom.xml ./
COPY .mvn ./.mvn
RUN chmod +x mvnw
RUN --mount=type=cache,id=m2,target=/root/.m2 \
    ./mvnw -B -q dependency:go-offline

COPY src ./src
RUN --mount=type=cache,id=m2,target=/root/.m2 \
    ./mvnw -B -q package -DskipTests \
 && cp target/*.jar app.jar

FROM eclipse-temurin:${JAVA_VERSION}-jre
WORKDIR /app
RUN groupadd --system app && useradd --system --gid app app
COPY --from=build /app/app.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
