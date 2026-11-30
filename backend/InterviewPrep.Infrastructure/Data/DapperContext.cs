using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace InterviewPrep.Infrastructure.Data;

/// <summary>
/// Creates and provides SQL Server connections for Dapper queries.
/// Registers custom type handlers (e.g. System.DateOnly) for Dapper.
/// </summary>
public class DapperContext
{
    private readonly string _connectionString;

    static DapperContext()
    {
        // Register DateOnly type handler for Dapper SQL mapping
        SqlMapper.AddTypeHandler(new DateOnlyTypeHandler());
    }

    public DapperContext(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found in configuration.");
    }

    /// <summary>
    /// Creates a new open SQL connection.
    /// Callers should wrap usage in a using block.
    /// </summary>
    public IDbConnection CreateConnection()
        => new SqlConnection(_connectionString);
}

/// <summary>
/// Handles mapping between .NET DateOnly and SQL Server DATE column.
/// </summary>
public class DateOnlyTypeHandler : SqlMapper.TypeHandler<DateOnly>
{
    public override void SetValue(IDbDataParameter parameter, DateOnly value)
    {
        parameter.DbType = DbType.Date;
        parameter.Value = value.ToDateTime(TimeOnly.MinValue);
    }

    public override DateOnly Parse(object value)
    {
        return value switch
        {
            DateTime dt => DateOnly.FromDateTime(dt),
            string s => DateOnly.Parse(s),
            _ => DateOnly.FromDateTime(Convert.ToDateTime(value))
        };
    }
}
