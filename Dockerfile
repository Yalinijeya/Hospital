# =========================================================
# STAGE 1: Build the Angular Frontend (UI)
# =========================================================
FROM node:18-alpine AS ui-build
WORKDIR /app

# Copy the frontend and backend project structures
COPY HospitalUI/ ./HospitalUI/
COPY HospitalAPI/ ./HospitalAPI/

# Navigate to the frontend directory and install dependencies
WORKDIR /app/HospitalUI
RUN npm install

# Angular 12's webpack needs the legacy OpenSSL provider on Node 17+
ENV NODE_OPTIONS=--openssl-legacy-provider

# Build the Angular application for production.
# The built files will output to ../HospitalAPI/wwwroot automatically via angular.json configurations.
RUN npm run build

# =========================================================
# STAGE 2: Build the C# ASP.NET Core API
# =========================================================
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS api-build
WORKDIR /app

# Copy the API project and restore dependencies
COPY HospitalAPI/HospitalAPI.csproj ./HospitalAPI/
RUN dotnet restore ./HospitalAPI/HospitalAPI.csproj

# Copy remaining source code and include static files generated in Stage 1
COPY HospitalAPI/ ./HospitalAPI/
COPY --from=ui-build /app/HospitalAPI/wwwroot ./HospitalAPI/wwwroot

# Publish the .NET application in Release mode
WORKDIR /app/HospitalAPI
RUN dotnet publish -c Release -o /app/out

# =========================================================
# STAGE 3: Runtime Environment
# =========================================================
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

# Copy the compiled output from Stage 2
COPY --from=api-build /app/out ./

# Create directory for the local JSON-file-based mock database
RUN mkdir -p /app/App_Data && chmod 777 /app/App_Data

# Expose the default ASP.NET Core port
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080

ENTRYPOINT ["dotnet", "HospitalAPI.dll"]
